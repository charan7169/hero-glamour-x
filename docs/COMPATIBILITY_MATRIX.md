# Universal UI/UX MCP V2.4 — Transport, Auth & Tool Compatibility Matrix

**Live Base URL:** `https://universal-uiux-mcp.onrender.com`  
**Branch:** `feat/design-intelligence-v2` (verified at commit `9047be0`)  
**Shared Registry:** `src/registry/toolRegistry.ts` (`TOOL_REGISTRY`, 44 MCP tools / 30 REST v2 endpoints)

---

## 1. Transport & Discovery Parity

| Capability | MCP (`/mcp`, Streamable HTTP) | REST v2 (`/api/v2/*`) | Legacy REST (`/api/*`) | OpenAPI 3.1 (`/openapi.json`) |
|---|---|---|---|---|
| **Source of Truth** | `TOOL_REGISTRY` (`src/registry/toolRegistry.ts`) | `TOOL_REGISTRY` | Mapped to `TOOL_REGISTRY` | Auto-generated via `z.toJSONSchema` |
| **Exposed Operations** | 44 tools | 30 endpoints | 16 legacy aliases | 30 paths under `2.4.0` |
| **Input Validation** | Strict Zod (`InputValidationError`) | Strict Zod (`400 validation_error`) | Strict Zod (`400 validation_error`) | Draft 2020-12 JSON Schemas |
| **Engine Parity** | Direct `executeRegisteredTool()` | Direct `executeRegisteredTool()` | Direct `executeRegisteredTool()` | Matches runtime schemas |
| **RBAC & Project Isolation** | `scopes` + `callerProjectId` | `scopes` + `callerProjectId` | `scopes` + `callerProjectId` | `OAuth2PKCE`, `BearerAuth`, `ApiKeyAuth` |
| **Audit Logging** | `tool_invoked` logged to SQLite | `tool_invoked` logged to SQLite | `tool_invoked` logged to SQLite | Documented |

---

## 2. Authentication & Operation-Level Permissions

| Auth Mechanism | `mcp:read` | `mcp:write` | `mcp:admin` | Project Isolation | Notes |
|---|---|---|---|---|---|
| **Stdio (Local MCP)** | Allowed | Allowed | Allowed | Caller / optional | Local developer trust |
| **`X-API-Key` / Static `Bearer`** | Allowed | Allowed | Allowed | Global unless scoped | Uses `MCP_AUTH_TOKEN` timing-safe compare |
| **OAuth 2.1 PKCE (`mcp:read mcp:write`)** | Allowed | Allowed | **Denied (`403`)** | Enforced via `allowed_project_id` | Standard ChatGPT / remote connector token |
| **OAuth 2.1 PKCE (`mcp:read` only)** | Allowed | **Denied (`403`)** | **Denied (`403`)** | Enforced via `allowed_project_id` | Narrowed via `refresh_token` scope subset |

### Admin-Restricted Operations (`adminOnly: true`, require `mcp:admin`)
1. `review_knowledge_proposal` (`POST /api/v2/proposals/review`)
2. `rollback_knowledge_version` (`POST /api/v2/knowledge/rollback`)
3. `reindex_embeddings` (`POST /api/v2/knowledge/reindex`)
4. `get_knowledge_audit_logs` (`POST /api/v2/audit/logs`)

---

## 3. OAuth 2.1 + ChatGPT Refresh-Token Compatibility

- **Discovery:** `/.well-known/oauth-protected-resource`, `/.well-known/oauth-protected-resource/mcp`, `/.well-known/oauth-authorization-server`
- **Registration:** `POST /oauth/register` (Dynamic Client Registration)
- **Authorization:** `GET/POST /oauth/authorize` (PKCE `S256` mandatory, `resource` audience binding)
- **Token & Refresh:** `POST /oauth/token`
  - Returns `Cache-Control: no-store` and `Pragma: no-cache`
  - Supports `client_secret_basic`, `client_secret_post`, and public PKCE (`none`)
  - Supports `grant_type=refresh_token` with single-use rotation, paired access-token revocation, `resource` verification, and optional `scope` narrowing (rejects escalation with `invalid_scope`)

---

## 4. Client Compatibility Summary

| Client | Transport | Auth Method | Status |
|---|---|---|---|
| **Antigravity / Local IDE** | `stdio` or `/mcp` Streamable HTTP | Local stdio / `X-API-Key` | Verified (44 tools) |
| **ChatGPT (Developer Mode MCP)** | `/mcp` Streamable HTTP | OAuth 2.1 PKCE S256 + Refresh | OAuth + DCR + Refresh verified live via HTTP; ChatGPT UI currently holds 12 cached tools from Dec 21 and returned HTTP 401 (`Reauthentication required`) on `Refresh tools` until user reconnects |
| **OpenAPI / Custom Actions / REST** | `/api/v2/*` JSON REST | `OAuth2PKCE`, `BearerAuth`, or `ApiKeyAuth` | Verified live (`30` endpoints in `/openapi.json`) |
| **MCP Inspector / HTTP SDK** | `/mcp` Streamable HTTP | OAuth 2.1 Bearer or `X-API-Key` | Verified live (`44` tools) |

---

## 5. Live Render Verification Evidence (`2026-12-26`)

Executed against `https://universal-uiux-mcp.onrender.com` after deploying commit `9047be0`:
- `GET /openapi.json` -> `200`, `openapi: 3.1.0`, `version: 2.4.0`, `30` REST v2 paths, `OAuth2PKCE` + `BearerAuth` + `ApiKeyAuth` security schemes.
- `POST /oauth/register` -> `POST /oauth/authorize` (PKCE S256) -> `POST /oauth/token` -> `POST /oauth/token` (`grant_type=refresh_token`, `scope=mcp:read`) -> `200`, `Cache-Control: no-store`, rotated `refresh_token`, narrowed `scope: mcp:read`.
- `POST /api/v2/audit/logs` with non-admin OAuth token -> `403 forbidden`.
- `POST /mcp` (`tools/list`) -> `200`, `44` tools discovered.
- `POST /mcp` (`evaluate_ui_layered`) vs `POST /api/v2/evaluate` -> identical scores (`designQuality: 66, usability: 67, accessibility: 67, performance: 66, maintainability: 68, originality: 64, clientCompliance: 66`).
- `POST /api/v2/knowledge/retrieve` -> `200`, `abstained: false`, `5` hits (`lexical-semantic-v2.1-128d`).
- `POST /api/v2/patterns/retrieve` -> `200`, `3` patterns returned.
- `POST /api/v2/audit/logs` with `X-API-Key` -> `200`, `5` recent audit entries returned.
