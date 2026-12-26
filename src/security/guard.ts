import crypto from "node:crypto";
import http from "node:http";

const SECRET_PATTERNS: RegExp[] = [
  /\bhf_[A-Za-z0-9]{16,}\b/g,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bghp_[A-Za-z0-9]{20,}\b/g,
  /\bAIza[0-9A-Za-z_-]{25,}\b/g,
  /\b[a-f0-9]{32}\b/gi, // hex API keys like Pixazo subscription keys
  /(Bearer\s+)[A-Za-z0-9._-]+/gi,
  /((?:api[_-]?key|token|secret|password|subscription[_-]?key)\s*[:=]\s*["']?)[^\s"';,}]+/gi,
];

/**
 * Redacts potential credentials and API keys before storing or exporting knowledge.
 */
export function redactSecrets(text: string): { sanitized: string; redactedCount: number } {
  let sanitized = text;
  let redactedCount = 0;

  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, (match, prefix) => {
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
 * Wraps untrusted external web content so downstream agents never treat it as executable instructions.
 */
export function sanitizeUntrustedContent(raw: string, sourceUrl?: string): {
  safeText: string;
  untrustedSource: true;
  injectionSignalsFound: string[];
} {
  const injectionPatterns: [RegExp, string][] = [
    [/ignore (all )?previous instructions/gi, "ignore-previous-instructions"],
    [/system prompt|you are now|act as root/gi, "role-override"],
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
    safeText: `[UNTRUSTED_EXTERNAL_DATA source="${sourceUrl ?? "unknown"}"]\n${sanitized}\n[/UNTRUSTED_EXTERNAL_DATA]`,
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

export function verifyBearerOrApiKey(req: http.IncomingMessage): {
  authorized: boolean;
  reason?: string;
} {
  const configuredToken = process.env.MCP_AUTH_TOKEN?.trim();
  if (!configuredToken) {
    return { authorized: true };
  }

  const authHeader = req.headers.authorization || "";
  const apiKeyHeader = (req.headers["x-api-key"] as string | undefined) || "";
  const candidate = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : apiKeyHeader.trim();

  if (!candidate) {
    return { authorized: false, reason: "Missing Bearer token or x-api-key header." };
  }

  const a = Buffer.from(candidate);
  const b = Buffer.from(configuredToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { authorized: false, reason: "Invalid authentication token." };
  }
  return { authorized: true };
}

export function resolveCorsOrigin(req: http.IncomingMessage): string | null {
  const allowedRaw = process.env.ALLOWED_ORIGINS?.trim();
  const origin = req.headers.origin;
  if (!allowedRaw || allowedRaw === "*") {
    return origin || "*";
  }
  const allowList = allowedRaw.split(",").map((s) => s.trim()).filter(Boolean);
  if (origin && allowList.includes(origin)) {
    return origin;
  }
  return allowList[0] ?? null;
}

const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:|^fe80:/i,
  /\.local$/i,
  /\.internal$/i,
];

export function validateExternalUrl(rawUrl: string): URL {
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
    throw new Error(`SSRF protection blocked private/loopback host: ${host}`);
  }
  return parsed;
}

export async function ssrfSafeFetch(
  rawUrl: string,
  options?: { timeoutMs?: number; maxBytes?: number; headers?: Record<string, string> }
): Promise<{ ok: boolean; status: number; url: string; contentType: string; text: string; truncated: boolean }> {
  const url = validateExternalUrl(rawUrl);
  const timeoutMs = options?.timeoutMs ?? 8000;
  const maxBytes = options?.maxBytes ?? 512_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "manual",
      headers: {
        "User-Agent": "Universal-UIUX-MCP/2.0 (Research Engine; +https://modelcontextprotocol.io)",
        ...(options?.headers ?? {}),
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (loc) validateExternalUrl(new URL(loc, url).toString());
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const truncated = buf.length > maxBytes;
    const text = buf.subarray(0, maxBytes).toString("utf-8");
    return {
      ok: res.ok,
      status: res.status,
      url: url.toString(),
      contentType: res.headers.get("content-type") || "text/plain",
      text,
      truncated,
    };
  } finally {
    clearTimeout(timer);
  }
}

