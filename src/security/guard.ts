import crypto from "node:crypto";
import dns from "node:dns";
import http from "node:http";
import net from "node:net";

const SECRET_PATTERNS: RegExp[] = [
  /\bhf_[A-Za-z0-9]{16,}\b/g,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bghp_[A-Za-z0-9]{20,}\b/g,
  /\bAIza[0-9A-Za-z_-]{25,}\b/g,
  /\b[a-f0-9]{32}\b/gi,
  /(Bearer\s+)[A-Za-z0-9._-]+/gi,
  /((?:api[_-]?key|token|secret|password|subscription[_-]?key)\s*[:=]\s*["']?)[^\s"';,}]+/gi,
];

export function redactSecrets(text: string): { sanitized: string; redactedCount: number } {
  let sanitized = text;
  let redactedCount = 0;

  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, (_match, prefix) => {
      redactedCount += 1;
      if (prefix && typeof prefix === "string") {
        return `${prefix}[REDACTED]`;
      }
      return "[REDACTED_SECRET]";
    });
  }

  return { sanitized, redactedCount };
}

/**
 * Recursively redacts secrets across strings, arrays, and nested objects.
 */
export function redactDeep<T>(value: T): { value: T; redactedCount: number } {
  let total = 0;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") {
      const r = redactSecrets(v);
      total += r.redactedCount;
      return r.sanitized;
    }
    if (Array.isArray(v)) {
      return v.map(walk);
    }
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v)) {
        out[k] = walk(val);
      }
      return out;
    }
    return v;
  };
  return { value: walk(value) as T, redactedCount: total };
}

export function sanitizeUntrustedContent(raw: string, sourceUrl?: string): {
  safeText: string;
  untrustedSource: true;
  injectionSignalsFound: string[];
} {
  const injectionPatterns: [RegExp, string][] = [
    [/ignore (all )?(previous|prior) instructions/gi, "ignore-previous-instructions"],
    [/system prompt|you are now|act as root|developer mode/gi, "role-override"],
    [/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "script-tag"],
  ];

  const injectionSignalsFound: string[] = [];
  let cleaned = raw;
  for (const [rx, label] of injectionPatterns) {
    if (rx.test(cleaned)) {
      injectionSignalsFound.push(label);
      cleaned = cleaned.replace(rx, `[FILTERED:${label}]`);
    }
  }

  const { sanitized } = redactSecrets(cleaned);
  return {
    safeText: `[UNTRUSTED_EXTERNAL_DATA source="${redactSecrets(sourceUrl ?? "unknown").sanitized}"]\n${sanitized}\n[/UNTRUSTED_EXTERNAL_DATA]`,
    untrustedSource: true,
    injectionSignalsFound,
  };
}

export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private readonly maxRequests = Number(process.env.RATE_LIMIT_MAX || 120),
    private readonly windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000)
  ) {}

  check(key: string): { allowed: boolean; remaining: number; resetMs: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > cutoff);

    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return {
        allowed: false,
        remaining: 0,
        resetMs: Math.max(1, recent[0] + this.windowMs - now),
      };
    }

    recent.push(now);
    this.hits.set(key, recent);
    return {
      allowed: true,
      remaining: this.maxRequests - recent.length,
      resetMs: this.windowMs,
    };
  }
}

export function getClientIp(req: http.IncomingMessage): string {
  const trustProxy = process.env.TRUST_PROXY === "true";
  if (trustProxy) {
    const xff = req.headers["x-forwarded-for"];
    if (typeof xff === "string" && xff.trim()) {
      return xff.split(",")[0].trim();
    }
  }
  return req.socket.remoteAddress || "unknown";
}

export function isRemoteExposureMode(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.RENDER === "true" ||
    process.env.HOST === "0.0.0.0"
  );
}

/**
 * Fail-closed authentication:
 * - If MCP_AUTH_TOKEN is set, requires exact constant-time Bearer or X-API-Key match.
 * - If MCP_AUTH_TOKEN is NOT set, fails closed unless ALLOW_UNAUTHENTICATED_LOCAL === "true" AND not in remote/production mode.
 */
export function verifyBearerOrApiKey(req: http.IncomingMessage): {
  authorized: boolean;
  statusCode?: number;
  reason?: string;
} {
  const configuredToken = process.env.MCP_AUTH_TOKEN?.trim();
  if (!configuredToken) {
    if (process.env.ALLOW_UNAUTHENTICATED_LOCAL === "true" && !isRemoteExposureMode()) {
      return { authorized: true };
    }
    return {
      authorized: false,
      statusCode: 503,
      reason: "Server authentication is fail-closed: set MCP_AUTH_TOKEN (or ALLOW_UNAUTHENTICATED_LOCAL=true for localhost dev).",
    };
  }

  const authHeader = req.headers.authorization || "";
  const apiKeyHeader = (req.headers["x-api-key"] as string | undefined) || "";
  const candidate = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : apiKeyHeader.trim();

  if (!candidate) {
    return { authorized: false, statusCode: 401, reason: "Missing Bearer token or X-API-Key header." };
  }

  const a = Buffer.from(candidate);
  const b = Buffer.from(configuredToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { authorized: false, statusCode: 401, reason: "Invalid authentication token." };
  }
  return { authorized: true };
}

export function resolveCorsOrigin(req: http.IncomingMessage): string | null {
  const allowedRaw = process.env.ALLOWED_ORIGINS?.trim();
  const origin = req.headers.origin;
  if (!allowedRaw) {
    if (!isRemoteExposureMode() && origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return origin;
    }
    return null;
  }
  if (allowedRaw === "*" && !isRemoteExposureMode()) {
    return origin || "*";
  }
  const allowList = allowedRaw.split(",").map((s) => s.trim()).filter(Boolean);
  if (origin && allowList.includes(origin)) {
    return origin;
  }
  return null;
}

const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.localhost$/i,
];

export function isPrivateOrReservedIp(rawIp: string): boolean {
  let ip = rawIp.toLowerCase().trim();
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  const version = net.isIP(ip);
  if (version === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true; // ULA
    if (ip.startsWith("fe8") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) return true; // link-local
    if (ip.startsWith("ff")) return true; // multicast
    return false;
  }
  return true;
}

export async function validateExternalUrlWithDns(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Blocked non-HTTP(S) protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (PRIVATE_HOST_PATTERNS.some((rx) => rx.test(host))) {
    throw new Error(`SSRF protection blocked private hostname: ${host}`);
  }
  if (net.isIP(host) && isPrivateOrReservedIp(host)) {
    throw new Error(`SSRF protection blocked private IP literal: ${host}`);
  }
  const resolved = await dns.promises.lookup(host, { all: true });
  if (!resolved.length) {
    throw new Error(`DNS resolution returned no addresses for ${host}`);
  }
  for (const entry of resolved) {
    if (isPrivateOrReservedIp(entry.address)) {
      throw new Error(`SSRF protection blocked resolved private IP ${entry.address} for ${host}`);
    }
  }
  return parsed;
}

export function validateExternalUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Blocked non-HTTP(S) protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (PRIVATE_HOST_PATTERNS.some((rx) => rx.test(host)) || (net.isIP(host) && isPrivateOrReservedIp(host))) {
    throw new Error(`SSRF protection blocked private/loopback host: ${host}`);
  }
  return parsed;
}

export async function ssrfSafeFetch(
  rawUrl: string,
  options?: { timeoutMs?: number; maxBytes?: number; maxRedirects?: number; headers?: Record<string, string> }
): Promise<{ ok: boolean; status: number; url: string; contentType: string; text: string; truncated: boolean }> {
  const timeoutMs = options?.timeoutMs ?? 8000;
  const maxBytes = options?.maxBytes ?? 512_000;
  const maxRedirects = options?.maxRedirects ?? 3;

  let currentUrl = await validateExternalUrlWithDns(rawUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const res = await fetch(currentUrl.toString(), {
        signal: controller.signal,
        redirect: "manual",
        headers: {
          "User-Agent": "Universal-UIUX-MCP/2.1 (Research Engine; +https://modelcontextprotocol.io)",
          ...(options?.headers ?? {}),
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) break;
        if (hop === maxRedirects) throw new Error(`Exceeded max redirects (${maxRedirects})`);
        currentUrl = await validateExternalUrlWithDns(new URL(loc, currentUrl).toString());
        continue;
      }

      // Streaming byte-limit enforcement
      const chunks: Buffer[] = [];
      let total = 0;
      let truncated = false;
      if (res.body) {
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const buf = Buffer.from(value);
          if (total + buf.length > maxBytes) {
            const remaining = maxBytes - total;
            if (remaining > 0) chunks.push(buf.subarray(0, remaining));
            truncated = true;
            await reader.cancel();
            break;
          }
          chunks.push(buf);
          total += buf.length;
        }
      }

      return {
        ok: res.ok,
        status: res.status,
        url: currentUrl.toString(),
        contentType: res.headers.get("content-type") || "text/plain",
        text: Buffer.concat(chunks).toString("utf-8"),
        truncated,
      };
    }
    throw new Error("Redirect loop terminated without response.");
  } finally {
    clearTimeout(timer);
  }
}
