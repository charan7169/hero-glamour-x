import crypto from "node:crypto";
import http from "node:http";
import { KnowledgeStore } from "../knowledge/store.js";
import { ssrfSafeFetch } from "./guard.js";
import { isSupabaseConfigured, upsertSupabaseRow, fetchSupabaseRows } from "../knowledge/supabaseSync.js";

export interface OAuthClientRecord {
  clientId: string;
  clientSecretHash: string | null;
  clientName: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: string;
  createdAt: string;
}

export interface AuthContext {
  authorized: boolean;
  statusCode?: number;
  reason?: string;
  authType?: "api-key" | "oauth2.1";
  subject?: string;
  allowedProjectId?: string | null;
  scopes?: string[];
}

function sha256Hex(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex");
}

function base64UrlSha256(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

function isValidRedirectUri(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:") return true;
    if (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) return true;
    return false;
  } catch {
    return false;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c));
}

export class OAuth21Provider {
  constructor(private readonly store: KnowledgeStore) {
    this.initTables();
  }

  private initTables() {
    this.store.getRawDb().exec(`
      CREATE TABLE IF NOT EXISTS oauth_clients (
        client_id TEXT PRIMARY KEY,
        client_secret_hash TEXT,
        client_name TEXT NOT NULL,
        redirect_uris_json TEXT NOT NULL,
        token_endpoint_auth_method TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS oauth_codes (
        code_hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        redirect_uri TEXT NOT NULL,
        code_challenge TEXT NOT NULL,
        resource TEXT NOT NULL,
        scope TEXT NOT NULL,
        subject TEXT NOT NULL,
        allowed_project_id TEXT,
        expires_at INTEGER NOT NULL,
        used INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS oauth_tokens (
        token_hash TEXT PRIMARY KEY,
        token_type TEXT NOT NULL,
        client_id TEXT NOT NULL,
        resource TEXT NOT NULL,
        scope TEXT NOT NULL,
        subject TEXT NOT NULL,
        allowed_project_id TEXT,
        paired_hash TEXT,
        expires_at INTEGER NOT NULL,
        revoked INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);
  }

  public getProtectedResourceMetadata(baseUrl: string) {
    const resourceUrl = `${baseUrl}/mcp`;
    return {
      resource: resourceUrl,
      authorization_servers: [baseUrl],
      scopes_supported: ["mcp:read", "mcp:write", "mcp:admin"],
      bearer_methods_supported: ["header"],
      resource_documentation: `${baseUrl}/`,
    };
  }

  public getAuthorizationServerMetadata(baseUrl: string) {
    return {
      issuer: baseUrl,
      authorization_endpoint: `${baseUrl}/oauth/authorize`,
      token_endpoint: `${baseUrl}/oauth/token`,
      registration_endpoint: `${baseUrl}/oauth/register`,
      revocation_endpoint: `${baseUrl}/oauth/revoke`,
      response_types_supported: ["code"],
      response_modes_supported: ["query"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
      scopes_supported: ["mcp:read", "mcp:write", "mcp:admin"],
      client_id_metadata_document_supported: true,
    };
  }

  public buildWwwAuthenticateHeader(baseUrl: string, error?: string): string {
    const prmUrl = `${baseUrl}/.well-known/oauth-protected-resource`;
    const base = `Bearer resource_metadata="${prmUrl}", scope="mcp:read mcp:write"`;
    return error ? `${base}, error="${error}"` : base;
  }

  /**
   * RFC 7591 Dynamic Client Registration
   */
  public registerClient(body: Record<string, unknown>) {
    const redirectUris = Array.isArray(body.redirect_uris)
      ? body.redirect_uris.filter((u): u is string => typeof u === "string" && isValidRedirectUri(u))
      : [];
    if (redirectUris.length === 0) {
      throw new Error("invalid_redirect_uri: At least one valid HTTPS or localhost redirect_uri is required.");
    }

    const clientName = typeof body.client_name === "string" && body.client_name.trim()
      ? body.client_name.trim().slice(0, 120)
      : "MCP OAuth Client";
    const authMethod =
      typeof body.token_endpoint_auth_method === "string" &&
      ["none", "client_secret_post", "client_secret_basic"].includes(body.token_endpoint_auth_method)
        ? body.token_endpoint_auth_method
        : "none";

    const clientId = `mcp_cli_${crypto.randomBytes(12).toString("hex")}`;
    const clientSecret = authMethod === "none" ? null : `mcp_sec_${crypto.randomBytes(24).toString("hex")}`;
    const secretHash = clientSecret ? sha256Hex(clientSecret) : null;
    const now = new Date().toISOString();

    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO oauth_clients (client_id, client_secret_hash, client_name, redirect_uris_json, token_endpoint_auth_method, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(clientId, secretHash, clientName, JSON.stringify(redirectUris), authMethod, now);

    this.store.logAudit("oauth_client_registered", "oauth", null, { clientId, clientName, authMethod });

    return {
      client_id: clientId,
      ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: authMethod,
      client_id_issued_at: Math.floor(Date.now() / 1000),
    };
  }

  public async resolveClient(clientId: string): Promise<OAuthClientRecord | null> {
    const row = this.store
      .getRawDb()
      .prepare("SELECT * FROM oauth_clients WHERE client_id = ?")
      .get(clientId) as Record<string, unknown> | undefined;

    if (row) {
      return {
        clientId: String(row.client_id),
        clientSecretHash: row.client_secret_hash ? String(row.client_secret_hash) : null,
        clientName: String(row.client_name),
        redirectUris: JSON.parse(String(row.redirect_uris_json)),
        tokenEndpointAuthMethod: String(row.token_endpoint_auth_method),
        createdAt: String(row.created_at),
      };
    }

    // Support Client ID Metadata Documents (CIMD) when client_id is an HTTPS URL
    if (clientId.startsWith("https://")) {
      try {
        const res = await ssrfSafeFetch(clientId, { timeoutMs: 4000, maxBytes: 64_000 });
        if (res.ok) {
          const doc = JSON.parse(res.text) as Record<string, unknown>;
          const uris = Array.isArray(doc.redirect_uris)
            ? doc.redirect_uris.filter((u): u is string => typeof u === "string" && isValidRedirectUri(u))
            : [];
          if (uris.length > 0) {
            return {
              clientId,
              clientSecretHash: null,
              clientName: String(doc.client_name || clientId),
              redirectUris: uris,
              tokenEndpointAuthMethod: "none",
              createdAt: new Date().toISOString(),
            };
          }
        }
      } catch {
        // ignore invalid CIMD fetch
      }
    }

    return null;
  }

  public validateResourceIndicator(resource: string | undefined, baseUrl: string): string {
    const canonical = `${baseUrl}/mcp`;
    if (!resource) return canonical;
    if (resource === canonical || resource === baseUrl) return canonical;
    throw new Error(`invalid_target: Resource "${resource}" does not match "${canonical}".`);
  }

  public renderAuthorizePage(params: {
    clientName: string;
    clientId: string;
    redirectUri: string;
    scope: string;
    state: string;
    codeChallenge: string;
    codeChallengeMethod: string;
    resource: string;
    error?: string;
  }): string {
    const errHtml = params.error
      ? `<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:10px 12px;border-radius:8px;font-size:0.88rem;margin-bottom:14px;">${escapeHtml(params.error)}</div>`
      : "";
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Authorize Universal UI/UX MCP</title>
  <style>
    body { margin:0; min-height:100dvh; display:grid; place-items:center; background:#fafafa; color:#18181b; font-family:system-ui,-apple-system,sans-serif; padding:16px; }
    .card { width:100%; max-width:440px; background:#fff; border:1px solid #e4e4e7; border-radius:16px; padding:24px; box-shadow:0 12px 32px rgba(0,0,0,0.06); }
    h1 { font-size:1.25rem; margin:0 0 6px; }
    p { font-size:0.88rem; color:#52525b; margin:0 0 16px; line-height:1.45; }
    .meta { background:#f4f4f5; border-radius:10px; padding:10px 12px; font-size:0.8rem; margin-bottom:16px; color:#27272a; }
    label { display:grid; gap:5px; font-size:0.82rem; font-weight:600; margin-bottom:12px; }
    input { min-height:44px; padding:10px 12px; border:1px solid #d4d4d8; border-radius:10px; font:inherit; }
    button { width:100%; min-height:46px; border:none; border-radius:10px; background:#18181b; color:#fff; font-weight:700; font-size:0.92rem; cursor:pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Authorize MCP Access</h1>
    <p><strong>${escapeHtml(params.clientName)}</strong> requests OAuth 2.1 (PKCE S256) access to Universal UI/UX MCP V2.4.</p>
    <div class="meta">
      <div><strong>Scopes:</strong> ${escapeHtml(params.scope)}</div>
      <div><strong>Resource:</strong> ${escapeHtml(params.resource)}</div>
    </div>
    ${errHtml}
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
      <input type="hidden" name="scope" value="${escapeHtml(params.scope)}" />
      <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}" />
      <input type="hidden" name="resource" value="${escapeHtml(params.resource)}" />
      <label>Server Access Passphrase (MCP_AUTH_TOKEN)
        <input type="password" name="passphrase" required autocomplete="current-password" placeholder="Enter your MCP_AUTH_TOKEN" />
      </label>
      <label>User / Identity Label
        <input type="text" name="subject" value="owner" required />
      </label>
      <label>Scoped Project ID (optional, leave blank for global)
        <input type="text" name="project_id" placeholder="e.g. client-acme" />
      </label>
      <button type="submit">Approve &amp; Connect</button>
    </form>
  </div>
</body>
</html>`;
  }

  public issueAuthorizationCode(params: {
    clientId: string;
    redirectUri: string;
    codeChallenge: string;
    codeChallengeMethod: string;
    resource: string;
    scope: string;
    subject: string;
    allowedProjectId: string | null;
  }): string {
    if (params.codeChallengeMethod !== "S256" || !params.codeChallenge) {
      throw new Error("invalid_request: OAuth 2.1 requires PKCE with code_challenge_method=S256.");
    }
    const code = `mcpoa_${crypto.randomBytes(24).toString("base64url")}`;
    const expiresAt = Date.now() + 120_000; // 2 min
    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO oauth_codes (code_hash, client_id, redirect_uri, code_challenge, resource, scope, subject, allowed_project_id, expires_at, used)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `)
      .run(
        sha256Hex(code),
        params.clientId,
        params.redirectUri,
        params.codeChallenge,
        params.resource,
        params.scope,
        params.subject,
        params.allowedProjectId,
        expiresAt
      );
    return code;
  }

  public exchangeAuthorizationCode(params: {
    code: string;
    clientId: string;
    redirectUri: string;
    codeVerifier: string;
    resource?: string;
    baseUrl: string;
  }) {
    const row = this.store
      .getRawDb()
      .prepare("SELECT * FROM oauth_codes WHERE code_hash = ?")
      .get(sha256Hex(params.code)) as Record<string, unknown> | undefined;

    if (!row) throw new Error("invalid_grant: Unknown authorization code.");
    if (Number(row.used) === 1) throw new Error("invalid_grant: Authorization code already used.");
    if (Date.now() > Number(row.expires_at)) throw new Error("invalid_grant: Authorization code expired.");
    if (String(row.client_id) !== params.clientId) throw new Error("invalid_grant: client_id mismatch.");
    if (String(row.redirect_uri) !== params.redirectUri) throw new Error("invalid_grant: redirect_uri mismatch.");

    // Verify PKCE S256
    const computedChallenge = base64UrlSha256(params.codeVerifier);
    const expectedChallenge = String(row.code_challenge);
    const a = Buffer.from(computedChallenge);
    const b = Buffer.from(expectedChallenge);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new Error("invalid_grant: PKCE code_verifier failed S256 verification.");
    }

    const expectedResource = String(row.resource);
    if (params.resource && params.resource !== expectedResource && params.resource !== params.baseUrl) {
      throw new Error("invalid_target: Resource mismatch.");
    }

    // Mark code single-use inside transaction and mint audience-bound access + refresh tokens
    return this.store.withTransaction(() => {
      this.store.getRawDb().prepare("UPDATE oauth_codes SET used = 1 WHERE code_hash = ?").run(sha256Hex(params.code));
      return this.mintTokenPair({
        clientId: params.clientId,
        resource: expectedResource,
        scope: String(row.scope),
        subject: String(row.subject),
        allowedProjectId: row.allowed_project_id ? String(row.allowed_project_id) : null,
      });
    });
  }

  public rotateRefreshToken(params: {
    refreshToken: string;
    clientId?: string;
    clientSecret?: string;
    scope?: string;
    resource?: string;
  }) {
    const refreshHash = sha256Hex(params.refreshToken);
    const row = this.store
      .getRawDb()
      .prepare("SELECT * FROM oauth_tokens WHERE token_hash = ? AND token_type = 'refresh'")
      .get(refreshHash) as Record<string, unknown> | undefined;

    if (!row) throw new Error("invalid_grant: Unknown refresh token.");
    if (Number(row.revoked) === 1) throw new Error("invalid_grant: Refresh token revoked.");
    if (Date.now() > Number(row.expires_at)) throw new Error("invalid_grant: Refresh token expired.");
    if (params.clientId && String(row.client_id) !== params.clientId) {
      throw new Error("invalid_grant: client_id mismatch.");
    }

    const clientRow = this.store
      .getRawDb()
      .prepare("SELECT client_secret_hash, token_endpoint_auth_method FROM oauth_clients WHERE client_id = ?")
      .get(String(row.client_id)) as Record<string, unknown> | undefined;
    if (clientRow?.client_secret_hash) {
      if (!params.clientSecret) {
        throw new Error("invalid_client: Missing client_secret for confidential client.");
      }
      const a = Buffer.from(sha256Hex(params.clientSecret));
      const b = Buffer.from(String(clientRow.client_secret_hash));
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        throw new Error("invalid_client: Invalid client_secret.");
      }
    }

    const grantedScope = String(row.scope);
    let nextScope = grantedScope;
    if (params.scope && params.scope.trim()) {
      const grantedSet = new Set(grantedScope.split(/\s+/).filter(Boolean));
      const requested = params.scope.trim().split(/\s+/).filter(Boolean);
      const unauthorized = requested.filter((s) => !grantedSet.has(s));
      if (unauthorized.length > 0) {
        throw new Error(`invalid_scope: Requested scope exceeds original grant (${unauthorized.join(", ")}).`);
      }
      nextScope = requested.join(" ");
    }

    const storedResource = String(row.resource);
    if (params.resource && params.resource !== storedResource && params.resource !== storedResource.replace(/\/mcp$/, "")) {
      throw new Error("invalid_target: Resource mismatch on refresh.");
    }

    return this.store.withTransaction(() => {
      // Rotate: revoke old refresh token and its paired access token
      this.store.getRawDb().prepare("UPDATE oauth_tokens SET revoked = 1 WHERE token_hash = ?").run(refreshHash);
      if (row.paired_hash) {
        this.store.getRawDb().prepare("UPDATE oauth_tokens SET revoked = 1 WHERE token_hash = ?").run(String(row.paired_hash));
      }
      return this.mintTokenPair({
        clientId: String(row.client_id),
        resource: storedResource,
        scope: nextScope,
        subject: String(row.subject),
        allowedProjectId: row.allowed_project_id ? String(row.allowed_project_id) : null,
      });
    });
  }

  private mintTokenPair(params: {
    clientId: string;
    resource: string;
    scope: string;
    subject: string;
    allowedProjectId: string | null;
  }) {
    const accessToken = `mcp_at_${crypto.randomBytes(32).toString("base64url")}`;
    const refreshToken = `mcp_rt_${crypto.randomBytes(32).toString("base64url")}`;
    const accessHash = sha256Hex(accessToken);
    const refreshHash = sha256Hex(refreshToken);
    const now = new Date().toISOString();
    const accessTtlSec = 3600;
    const refreshTtlMs = 30 * 24 * 3600 * 1000;

    const stmt = this.store.getRawDb().prepare(`
      INSERT INTO oauth_tokens (token_hash, token_type, client_id, resource, scope, subject, allowed_project_id, paired_hash, expires_at, revoked, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    `);

    stmt.run(
      accessHash,
      "access",
      params.clientId,
      params.resource,
      params.scope,
      params.subject,
      params.allowedProjectId,
      refreshHash,
      Date.now() + accessTtlSec * 1000,
      now
    );
    stmt.run(
      refreshHash,
      "refresh",
      params.clientId,
      params.resource,
      params.scope,
      params.subject,
      params.allowedProjectId,
      accessHash,
      Date.now() + refreshTtlMs,
      now
    );

    this.store.logAudit("oauth_token_minted", params.subject, params.allowedProjectId, {
      clientId: params.clientId,
      resource: params.resource,
      scope: params.scope,
    });

    if (isSupabaseConfigured()) {
      const accessExp = Date.now() + accessTtlSec * 1000;
      const refreshExp = Date.now() + refreshTtlMs;
      void upsertSupabaseRow("oauth_tokens", {
        token_hash: accessHash,
        token_type: "access",
        client_id: params.clientId,
        resource: params.resource,
        scope: params.scope,
        subject: params.subject,
        allowed_project_id: params.allowedProjectId,
        paired_hash: refreshHash,
        expires_at: accessExp,
        revoked: 0,
        created_at: now,
      }, "token_hash");
      void upsertSupabaseRow("oauth_tokens", {
        token_hash: refreshHash,
        token_type: "refresh",
        client_id: params.clientId,
        resource: params.resource,
        scope: params.scope,
        subject: params.subject,
        allowed_project_id: params.allowedProjectId,
        paired_hash: accessHash,
        expires_at: refreshExp,
        revoked: 0,
        created_at: now,
      }, "token_hash");
    }

    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: accessTtlSec,
      refresh_token: refreshToken,
      scope: params.scope,
      resource: params.resource,
    };
  }

  public async hydrateFromSupabase(): Promise<number> {
    if (!isSupabaseConfigured()) return 0;
    let restored = 0;
    const rows = await fetchSupabaseRows<Record<string, unknown>>(
      "oauth_tokens",
      "select=*&revoked=eq.0"
    );
    const stmt = this.store.getRawDb().prepare(`
      INSERT INTO oauth_tokens (token_hash, token_type, client_id, resource, scope, subject, allowed_project_id, paired_hash, expires_at, revoked, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(token_hash) DO UPDATE SET revoked=excluded.revoked, expires_at=excluded.expires_at
    `);
    for (const r of rows) {
      try {
        stmt.run(
          String(r.token_hash),
          String(r.token_type),
          String(r.client_id),
          String(r.resource),
          String(r.scope),
          String(r.subject),
          r.allowed_project_id ? String(r.allowed_project_id) : null,
          r.paired_hash ? String(r.paired_hash) : null,
          Number(r.expires_at),
          Number(r.revoked ?? 0),
          String(r.created_at || new Date().toISOString())
        );
        restored += 1;
      } catch {
        // skip malformed row
      }
    }
    return restored;
  }

  public revokeToken(token: string): boolean {
    const res = this.store
      .getRawDb()
      .prepare("UPDATE oauth_tokens SET revoked = 1 WHERE token_hash = ? OR paired_hash = ?")
      .run(sha256Hex(token), sha256Hex(token));
    return Number(res.changes) > 0;
  }

  public verifyAccessToken(token: string, expectedBaseUrl: string): AuthContext {
    const row = this.store
      .getRawDb()
      .prepare("SELECT * FROM oauth_tokens WHERE token_hash = ? AND token_type = 'access'")
      .get(sha256Hex(token)) as Record<string, unknown> | undefined;

    if (!row) return { authorized: false, statusCode: 401, reason: "Invalid OAuth access token." };
    if (Number(row.revoked) === 1) return { authorized: false, statusCode: 401, reason: "OAuth access token revoked." };
    if (Date.now() > Number(row.expires_at)) return { authorized: false, statusCode: 401, reason: "OAuth access token expired." };

    const resUrl = String(row.resource);
    if (resUrl !== `${expectedBaseUrl}/mcp` && resUrl !== expectedBaseUrl) {
      return { authorized: false, statusCode: 401, reason: "OAuth token audience mismatch." };
    }

    return {
      authorized: true,
      authType: "oauth2.1",
      subject: String(row.subject),
      allowedProjectId: row.allowed_project_id ? String(row.allowed_project_id) : null,
      scopes: String(row.scope).split(/\s+/).filter(Boolean),
    };
  }

  public verifyPassphrase(passphrase: string): boolean {
    const configuredToken = process.env.MCP_AUTH_TOKEN?.trim();
    if (!configuredToken) return false;
    const a = Buffer.from(passphrase.trim());
    const b = Buffer.from(configuredToken);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
}

export function extractBearerToken(req: http.IncomingMessage): string | null {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7).trim() || null;
  return null;
}
