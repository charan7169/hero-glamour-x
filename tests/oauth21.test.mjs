import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { KnowledgeStore } from "../dist/knowledge/store.js";
import { OAuth21Provider } from "../dist/security/oauth21.js";

test("OAuth 2.1 PRM, AS metadata, DCR, PKCE S256, token exchange, refresh rotation & audience binding", () => {
  const store = new KnowledgeStore(":memory:");
  const oauth = new OAuth21Provider(store);
  const baseUrl = "https://universal-uiux-mcp.onrender.com";

  try {
    // 1. Metadata checks
    const prm = oauth.getProtectedResourceMetadata(baseUrl);
    assert.equal(prm.resource, `${baseUrl}/mcp`);
    assert.deepEqual(prm.authorization_servers, [baseUrl]);

    const asMeta = oauth.getAuthorizationServerMetadata(baseUrl);
    assert.ok(asMeta.code_challenge_methods_supported.includes("S256"));
    assert.equal(asMeta.registration_endpoint, `${baseUrl}/oauth/register`);

    const wwwAuth = oauth.buildWwwAuthenticateHeader(baseUrl);
    assert.ok(wwwAuth.includes(`resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`));

    // 2. Dynamic Client Registration (rejects invalid redirect_uri, accepts HTTPS)
    assert.throws(() => oauth.registerClient({ redirect_uris: ["javascript:alert(1)"] }), /invalid_redirect_uri/);
    const reg = oauth.registerClient({
      client_name: "ChatGPT Connector",
      redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
      token_endpoint_auth_method: "none",
    });
    assert.ok(reg.client_id.startsWith("mcp_cli_"));

    // 3. PKCE S256 authorization code & exchange
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");

    // Plain method must be rejected
    assert.throws(
      () =>
        oauth.issueAuthorizationCode({
          clientId: reg.client_id,
          redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect",
          codeChallenge,
          codeChallengeMethod: "plain",
          resource: `${baseUrl}/mcp`,
          scope: "mcp:read mcp:write",
          subject: "charan",
          allowedProjectId: "proj-alpha",
        }),
      /PKCE/
    );

    const code = oauth.issueAuthorizationCode({
      clientId: reg.client_id,
      redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect",
      codeChallenge,
      codeChallengeMethod: "S256",
      resource: `${baseUrl}/mcp`,
      scope: "mcp:read mcp:write",
      subject: "charan",
      allowedProjectId: "proj-alpha",
    });

    // Wrong verifier must fail
    assert.throws(
      () =>
        oauth.exchangeAuthorizationCode({
          code,
          clientId: reg.client_id,
          redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect",
          codeVerifier: "wrong-verifier",
          resource: `${baseUrl}/mcp`,
          baseUrl,
        }),
      /PKCE code_verifier/
    );

    // Valid verifier succeeds
    const tokens = oauth.exchangeAuthorizationCode({
      code,
      clientId: reg.client_id,
      redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect",
      codeVerifier,
      resource: `${baseUrl}/mcp`,
      baseUrl,
    });
    assert.ok(tokens.access_token.startsWith("mcp_at_"));
    assert.ok(tokens.refresh_token.startsWith("mcp_rt_"));

    // Single-use code replay must fail
    assert.throws(
      () =>
        oauth.exchangeAuthorizationCode({
          code,
          clientId: reg.client_id,
          redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect",
          codeVerifier,
          resource: `${baseUrl}/mcp`,
          baseUrl,
        }),
      /already used/
    );

    // Verify access token audience & project binding
    const ctx = oauth.verifyAccessToken(tokens.access_token, baseUrl);
    assert.equal(ctx.authorized, true);
    assert.equal(ctx.allowedProjectId, "proj-alpha");
    assert.equal(ctx.subject, "charan");

    // Audience mismatch must fail
    const badAud = oauth.verifyAccessToken(tokens.access_token, "https://evil.example.com");
    assert.equal(badAud.authorized, false);

    // Refresh token rotation revokes old token and issues new pair
    const rotated = oauth.rotateRefreshToken({ refreshToken: tokens.refresh_token, clientId: reg.client_id });
    assert.notEqual(rotated.access_token, tokens.access_token);
    assert.equal(oauth.verifyAccessToken(tokens.access_token, baseUrl).authorized, false);
    assert.equal(oauth.verifyAccessToken(rotated.access_token, baseUrl).authorized, true);
  } finally {
    store.close();
  }
});
