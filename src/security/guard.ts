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
