import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const tmpDb = path.join(os.tmpdir(), `uiux-registry-test-${Date.now()}.sqlite`);
process.env.UIUX_KB_PATH = tmpDb;
process.env.MCP_AUTH_TOKEN = "test-registry-secret-token";

const {
  TOOL_REGISTRY,
  buildOpenApiFromRegistry,
  executeRegisteredTool,
  getToolByName,
  getToolByRestRoute,
  PermissionDeniedError,
  InputValidationError,
} = await import("../dist/registry/toolRegistry.js");
const { getSharedKnowledgeStore, getSharedOAuthProvider, createMcpServer } = await import("../dist/serverFactory.js");

test("OpenAPI 3.1 spec is auto-generated from TOOL_REGISTRY with all security schemes", () => {
  const spec = buildOpenApiFromRegistry("https://universal-uiux-mcp.onrender.com");
  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.info.version, "2.4.0");

  const restTools = TOOL_REGISTRY.filter((t) => Boolean(t.rest));
  const pathCount = Object.values(spec.paths).reduce(
    (acc, methods) => acc + Object.keys(methods).length,
    0
  );
  assert.equal(pathCount, restTools.length, "OpenAPI operation count must match TOOL_REGISTRY REST count");
  assert.ok(restTools.length >= 25, `Expected >=25 REST operations, got ${restTools.length}`);

  // Verify security schemes
  const schemes = spec.components.securitySchemes;
  assert.ok(schemes.OAuth2PKCE, "OAuth2PKCE scheme missing");
  assert.ok(schemes.BearerAuth, "BearerAuth scheme missing");
  assert.ok(schemes.ApiKeyAuth, "ApiKeyAuth scheme missing");

  // Verify advanced V2.4 endpoints exist
  assert.ok(spec.paths["/api/v2/knowledge/retrieve"], "Missing RAG retrieve REST route");
  assert.ok(spec.paths["/api/v2/evaluate"], "Missing layered evaluation REST route");
  assert.ok(spec.paths["/api/v2/research"], "Missing research REST route");
  assert.ok(spec.paths["/api/v2/patterns/retrieve"], "Missing patterns retrieve REST route");
  assert.ok(spec.paths["/api/v2/command"], "Missing command REST route");
  assert.ok(spec.paths["/api/v2/knowledge/rollback"], "Missing rollback admin REST route");
});

test("Operation-level permissions block non-admin OAuth tokens on adminOnly & write tools", async () => {
  const nonAdminCtx = {
    transport: "rest",
    authType: "oauth2.1",
    actor: "chatgpt-user",
    callerProjectId: null,
    scopes: ["mcp:read", "mcp:write"],
  };

  for (const adminTool of ["rollback_knowledge_version", "review_knowledge_proposal", "reindex_embeddings", "get_knowledge_audit_logs"]) {
    const def = getToolByName(adminTool);
    assert.ok(def, `Missing tool ${adminTool}`);
    await assert.rejects(
      () => executeRegisteredTool(def, {}, nonAdminCtx),
      PermissionDeniedError,
      `${adminTool} must reject non-admin OAuth token`
    );
  }

  const readOnlyCtx = {
    transport: "rest",
    authType: "oauth2.1",
    actor: "reader",
    callerProjectId: null,
    scopes: ["mcp:read"],
  };
  await assert.rejects(
    () => executeRegisteredTool(getToolByName("update_user_preferences"), { category: "motion", preference: "Smooth scrub", sentiment: "positive" }, readOnlyCtx),
    PermissionDeniedError,
    "mcp:write tool must reject read-only token"
  );

  // Invalid inputs reject with InputValidationError
  await assert.rejects(
    () => executeRegisteredTool(getToolByName("evaluate_ui_layered"), { code: "x", mode: "not-a-mode" }, nonAdminCtx),
    InputValidationError
  );
});

test("MCP and REST execute the exact same engine & enforce project isolation", async () => {
  const mcpCtx = { transport: "mcp", authType: "oauth2.1", actor: "user1", callerProjectId: "proj-alpha", scopes: ["mcp:read", "mcp:write"] };
  const restCtx = { transport: "rest", authType: "oauth2.1", actor: "user1", callerProjectId: "proj-alpha", scopes: ["mcp:read", "mcp:write"] };
  const adminCtx = { transport: "rest", authType: "api-key", actor: "admin", callerProjectId: "proj-alpha", scopes: ["mcp:read", "mcp:write", "mcp:admin"] };

  const prop = await executeRegisteredTool(getToolByName("propose_knowledge_update"), {
    projectId: "proj-alpha",
    outcomeType: "verified_outcome",
    category: "pattern",
    epistemicType: "project-specific",
    title: "Alpha Scroll Choreography",
    summary: "Pin hero stage with GPU-composited transform and reduced-motion fallback.",
    content: "Pin hero stage with transform translate3d and matchMedia prefers-reduced-motion.",
    provenance: "https://example.com/alpha",
    license: "MIT",
    confidence: 0.9,
  }, mcpCtx);

  if (prop?.proposal?.id) {
    await executeRegisteredTool(getToolByName("review_knowledge_proposal"), {
      proposalId: prop.proposal.id,
      decision: "approve",
      reviewer: "admin-verifier",
    }, adminCtx);
  }

  const evalDef = getToolByRestRoute("POST", "/api/v2/evaluate");
  const ragDef = getToolByRestRoute("POST", "/api/v2/knowledge/retrieve");
  assert.ok(evalDef && ragDef);

  const args = {
    code: `<main><h1>Alpha</h1><section style="transform:translate3d(0,0,0)">Content</section></main>`,
    mode: "cinematic-scroll",
    platform: "web",
  };

  const evalMcp = await executeRegisteredTool(evalDef, args, mcpCtx);
  const evalRest = await executeRegisteredTool(evalDef, args, restCtx);
  assert.deepEqual(evalMcp, evalRest, "MCP and REST evaluation results must be identical");

  const ragMcp = await executeRegisteredTool(ragDef, { query: "GPU composited transform", projectId: "proj-alpha" }, mcpCtx);
  const ragRest = await executeRegisteredTool(ragDef, { query: "GPU composited transform", projectId: "proj-alpha" }, restCtx);
  assert.equal(ragMcp.hits.length, ragRest.hits.length);
  assert.ok(ragRest.hits.length >= 1, "Should retrieve proj-alpha knowledge");

  // Cross-project isolation
  const otherProjCtx = { transport: "rest", authType: "oauth2.1", actor: "user2", callerProjectId: "proj-beta", scopes: ["mcp:read"] };
  await assert.rejects(
    () => executeRegisteredTool(ragDef, { query: "GPU composited transform", projectId: "proj-alpha" }, otherProjCtx),
    /Unauthorized cross-project access/i
  );

  // McpServer registers the full registry
  const mcpServer = createMcpServer({ authType: "oauth2.1", scopes: ["mcp:read", "mcp:write"], callerProjectId: "proj-alpha" });
  assert.ok(mcpServer);
});

test("OAuth 2.1 refresh token rotation supports scope narrowing and rejects escalation", () => {
  const oauth = getSharedOAuthProvider();
  const baseUrl = "https://universal-uiux-mcp.onrender.com";
  const client = oauth.registerClient({
    client_name: "ChatGPT Refresh Test",
    redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
    token_endpoint_auth_method: "none",
  });

  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const code = oauth.issueAuthorizationCode({
    clientId: client.client_id,
    redirectUri: client.redirect_uris[0],
    codeChallenge: challenge,
    codeChallengeMethod: "S256",
    resource: `${baseUrl}/mcp`,
    scope: "mcp:read mcp:write",
    subject: "chatgpt-tester",
    allowedProjectId: null,
  });

  const initial = oauth.exchangeAuthorizationCode({
    code,
    clientId: client.client_id,
    redirectUri: client.redirect_uris[0],
    codeVerifier: verifier,
    resource: `${baseUrl}/mcp`,
    baseUrl,
  });

  // Escalation to mcp:admin must fail
  assert.throws(
    () => oauth.rotateRefreshToken({ refreshToken: initial.refresh_token, clientId: client.client_id, scope: "mcp:read mcp:admin" }),
    /invalid_scope/
  );

  // Narrowing to mcp:read must succeed and revoke old refresh token
  const rotated = oauth.rotateRefreshToken({
    refreshToken: initial.refresh_token,
    clientId: client.client_id,
    scope: "mcp:read",
    resource: `${baseUrl}/mcp`,
  });
  assert.equal(rotated.scope, "mcp:read");
  assert.notEqual(rotated.refresh_token, initial.refresh_token);

  // Reusing old refresh token fails
  assert.throws(
    () => oauth.rotateRefreshToken({ refreshToken: initial.refresh_token, clientId: client.client_id }),
    /revoked/i
  );

  try {
    getSharedKnowledgeStore().close();
    fs.unlinkSync(tmpDb);
  } catch {}
});
