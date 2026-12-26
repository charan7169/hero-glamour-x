#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  createMcpServer,
  getSharedKnowledgeStore,
  getSharedPatternLibrary,
  getSharedPreferenceStore,
  getSharedOAuthProvider,
} from "./serverFactory.js";
import { DESIGN_MODES, DesignModeId, buildDesignSystemSpec } from "./modes.js";
import { generateScaffold } from "./scaffolds.js";
import { auditUiCode } from "./auditor.js";
import { evaluateUiLayered } from "./evaluation/layeredEvaluator.js";
import {
  runRetrievalBenchmark,
  listProposals,
  reviewKnowledgeProposal,
} from "./evolution/pipeline.js";
import { listResearchProviders } from "./research/engine.js";
import { executeCommand } from "./commands/interpreter.js";
import {
  SlidingWindowRateLimiter,
  verifyBearerOrApiKey,
  resolveCorsOrigin,
  getClientIp,
} from "./security/guard.js";
import { extractBearerToken, AuthContext } from "./security/oauth21.js";
import { generatePixazoAssetWithFallback, generateLtxVideo } from "./pixazo.js";
import { GENERATOR_LIMITS, buildPromoStoryboard, buildFfmpegCommands } from "./videoPipeline.js";
import { selectWebsiteTemplate } from "./templates.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 1_048_576; // 1 MB hard request payload limit
const rateLimiter = new SlidingWindowRateLimiter();

function setCors(req: http.IncomingMessage, res: http.ServerResponse) {
  const origin = resolveCorsOrigin(req);
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id, Authorization, X-API-Key");
}

function sendJson(req: http.IncomingMessage, res: http.ServerResponse, status: number, data: unknown) {
  setCors(req, res);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

async function readRawBody(req: http.IncomingMessage): Promise<{ raw: string; contentType: string }> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new Error(`Payload exceeds ${MAX_BODY_BYTES} byte limit.`);
    }
    chunks.push(buf);
  }
  return {
    raw: Buffer.concat(chunks).toString("utf-8").trim(),
    contentType: String(req.headers["content-type"] || "").toLowerCase(),
  };
}

async function readFormOrJsonBody(req: http.IncomingMessage): Promise<Record<string, any>> {
  const { raw, contentType } = await readRawBody(req);
  if (!raw) return {};
  if (contentType.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(raw).entries());
  }
  return JSON.parse(raw);
}

function authenticateRequest(req: http.IncomingMessage, baseUrl: string): AuthContext {
  const oauth = getSharedOAuthProvider();
  const bearer = extractBearerToken(req);
  if (bearer && bearer.startsWith("mcp_at_")) {
    return oauth.verifyAccessToken(bearer, baseUrl);
  }
  const apiRes = verifyBearerOrApiKey(req);
  if (!apiRes.authorized) {
    return { authorized: false, statusCode: apiRes.statusCode || 401, reason: apiRes.reason };
  }
  return {
    authorized: true,
    authType: "api-key",
    subject: "api-key-client",
    allowedProjectId: null,
    scopes: ["mcp:read", "mcp:write", "mcp:admin"],
  };
}

function buildOpenApiSpec(baseUrl: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "Universal UI/UX & AI Promo Video API",
      version: "2.4.0",
      description: "Cloud API for website template selection, multi-ratio AI video storyboarding, tool limit checks, phone-safe ffmpeg commands, and UI scaffolds.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/template": {
        post: {
          operationId: "selectWebsiteTemplate",
          summary: "Select best free dynamic or standard static website template",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["prompt"],
                  properties: {
                    prompt: { type: "string" },
                    websiteType: { type: "string", enum: ["scroll-video-showcase", "saas-landing", "3d-interactive", "portfolio-agency", "ecommerce-product", "dashboard-app"] },
                    dynamicPreference: { type: "string", enum: ["free-dynamic", "standard-static", "auto"] },
                    brandName: { type: "string" },
                    includeVideoSnippet: { type: "boolean" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Template recommendation" } },
        },
      },
      "/api/limits": {
        get: {
          operationId: "lookupToolLimits",
          summary: "Get verified free/paid limits for AI video/image generators",
          responses: { "200": { description: "Limits list" } },
        },
      },
      "/api/storyboard": {
        post: {
          operationId: "planPromoStoryboard",
          summary: "Build a keyframe-first 16:9 + 9:16 promo video storyboard",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["productName", "exactModel", "fixedProductFacts", "shots"],
                  properties: {
                    productName: { type: "string" },
                    exactModel: { type: "string" },
                    targetRatios: { type: "array", items: { type: "string" } },
                    fixedProductFacts: { type: "array", items: { type: "string" } },
                    allowTextOnVideo: { type: "boolean" },
                    strictestClipMaxSec: { type: "number" },
                    shots: {
                      type: "array",
                      items: {
                        type: "object",
                        required: ["name", "durationSec", "cameraMove", "productDetail", "scrollStopTitle"],
                        properties: {
                          name: { type: "string" },
                          durationSec: { type: "number" },
                          cameraMove: { type: "string" },
                          productDetail: { type: "string" },
                          scrollStopTitle: { type: "string" },
                          scrollStopSubtitle: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Storyboard JSON" } },
        },
      },
      "/api/ffmpeg": {
        post: {
          operationId: "buildFfmpegPipeline",
          summary: "Generate phone-compatible yuv420p H.264 ffmpeg commands",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["operation", "inputs"],
                  properties: {
                    operation: { type: "string", enum: ["stitch_xfade", "blur_fill_916", "extract_frame", "probe_video"] },
                    inputs: { type: "array", items: { type: "string" } },
                    output: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "FFmpeg command" } },
        },
      },
      "/api/scaffold": {
        post: {
          operationId: "generateUiScaffold",
          summary: "Generate Web or Android Compose UI starter code",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["mode", "target"],
                  properties: {
                    mode: { type: "string", enum: ["anti-ai-slop", "cinematic-scroll", "spatial-bento", "interactive-3d"] },
                    target: { type: "string", enum: ["web-html", "web-react", "android-compose"] },
                    brandName: { type: "string" },
                    accentColor: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Starter code" } },
        },
      },
    },
  };
}

function getMobileStudioHtml(baseUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Universal UI/UX Cloud Studio &amp; MCP</title>
  <style>
    :root { --bg:#fafafa; --surface:#ffffff; --ink:#18181b; --muted:#52525b; --border:#e4e4e7; --accent:#18181b; --red:#dc2626; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; padding-bottom: 48px; }
    header { position: sticky; top: 0; z-index: 40; background: rgba(255,255,255,0.92); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .brand { font-weight: 800; font-size: 1rem; letter-spacing: -0.02em; }
    .pill { font-size: 0.75rem; font-weight: 600; padding: 6px 10px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); text-decoration: none; }
    main { max-width: 920px; margin: 0 auto; padding: 18px 16px; display: grid; gap: 16px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 16px; }
    h1 { font-size: 1.45rem; letter-spacing: -0.03em; margin-bottom: 6px; }
    h2 { font-size: 1.05rem; margin-bottom: 10px; }
    p.sub { color: var(--muted); font-size: 0.9rem; }
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; }
    .tab-btn { min-height: 44px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); font-weight: 600; font-size: 0.85rem; cursor: pointer; }
    .tab-btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
    .panel { display: none; gap: 12px; }
    .panel.active { display: grid; }
    label { display: grid; gap: 5px; font-size: 0.82rem; font-weight: 600; color: var(--muted); }
    input, select, textarea { width: 100%; min-height: 44px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border); background: #fff; color: var(--ink); font: inherit; font-size: 0.92rem; }
    textarea { min-height: 88px; resize: vertical; }
    button.primary { min-height: 46px; padding: 0 18px; border-radius: 10px; border: none; background: var(--accent); color: #fff; font-weight: 700; font-size: 0.92rem; cursor: pointer; }
    pre { background: #09090b; color: #e4e4e7; padding: 14px; border-radius: 12px; overflow-x: auto; font-size: 0.8rem; line-height: 1.45; white-space: pre-wrap; word-break: break-word; max-height: 420px; }
    .endpoint { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; font-size: 0.82rem; background: #f4f4f5; }
    .endpoint code { overflow-x: auto; font-family: ui-monospace, monospace; }
    .copy-btn { min-height: 36px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--border); background: #fff; font-weight: 600; cursor: pointer; flex-shrink: 0; }
  </style>
</head>
<body>
  <header>
    <div class="brand">Universal UI/UX Cloud Studio</div>
    <a class="pill" href="/skill" target="_blank">SKILL.md</a>
  </header>
  <main>
    <section class="card">
      <h1>Generate From Mobile or Any AI</h1>
      <p class="sub">Cloud MCP + REST studio for template selection, multi-ratio promo video storyboards, tool limits, phone-safe ffmpeg commands, and UI scaffolds.</p>
      <div style="display:grid;gap:8px;margin-top:12px;">
        <div class="endpoint"><span><strong>Claude / Remote MCP:</strong> <code>${baseUrl}/mcp</code></span><button class="copy-btn" onclick="copyText('${baseUrl}/mcp', this)">Copy</button></div>
        <div class="endpoint"><span><strong>ChatGPT OpenAPI:</strong> <code>${baseUrl}/openapi.json</code></span><button class="copy-btn" onclick="copyText('${baseUrl}/openapi.json', this)">Copy</button></div>
      </div>
    </section>

    <div class="tabs">
      <button class="tab-btn active" onclick="showTab('tpl', this)">Template</button>
      <button class="tab-btn" onclick="showTab('story', this)">Storyboard</button>
      <button class="tab-btn" onclick="showTab('limits', this)">Tool Limits</button>
      <button class="tab-btn" onclick="showTab('ffmpeg', this)">FFmpeg</button>
      <button class="tab-btn" onclick="showTab('scaffold', this)">UI Code</button>
      <button class="tab-btn" onclick="showTab('asset', this)">AI Image</button>
    </div>

    <section id="tab-tpl" class="card panel active">
      <h2>Select Free Dynamic or Standard Static Template</h2>
      <label>What are you building?
        <textarea id="tpl-prompt" placeholder="e.g. Scroll-driven racing video website for a motorcycle with specs and booking"></textarea>
      </label>
      <label>Hosting Preference
        <select id="tpl-pref">
          <option value="auto">Auto (Best Fit)</option>
          <option value="standard-static">Standard Static</option>
          <option value="free-dynamic">Free Dynamic</option>
        </select>
      </label>
      <button class="primary" onclick="runApi('/api/template', { prompt: val('tpl-prompt'), dynamicPreference: val('tpl-pref'), includeVideoSnippet: true })">Get Template Plan</button>
    </section>

    <section id="tab-story" class="card panel">
      <h2>Keyframe-First Multi-Ratio Storyboard (16:9 + 9:16)</h2>
      <label>Product &amp; Exact Model<input id="st-product" value="Hero Glamour X 125" /></label>
      <label>Fixed Product Facts (comma-separated)<input id="st-facts" value="single-cylinder air-cooled engine, GLAMOUR lettering on tank" /></label>
      <label>Shots (comma-separated titles)<input id="st-shots" value="Race Launch, Engine Pop-Out, Cruise Control, Saree Guard" /></label>
      <button class="primary" onclick="genStoryboard()">Generate Storyboard</button>
    </section>

    <section id="tab-limits" class="card panel">
      <h2>Check Free-Tier Generator Limits</h2>
      <p class="sub">Verify max clip length, daily quotas, watermarks, and automation notes before generating.</p>
      <button class="primary" onclick="runGet('/api/limits')">Load All Generator Limits</button>
    </section>

    <section id="tab-ffmpeg" class="card panel">
      <h2>Phone-Safe FFmpeg Builder (yuv420p + faststart)</h2>
      <label>Operation
        <select id="ff-op">
          <option value="stitch_xfade">Crossfade Stitch (yuv420p + H.264)</option>
          <option value="blur_fill_916">16:9 to 9:16 Blurred Background Fill</option>
          <option value="extract_frame">Extract Last/Timestamp Frame</option>
          <option value="probe_video">Probe Codec &amp; Pixel Format</option>
        </select>
      </label>
      <label>Input File(s) (comma-separated)<input id="ff-in" value="clip1.mp4, clip2.mp4" /></label>
      <button class="primary" onclick="runApi('/api/ffmpeg', { operation: val('ff-op'), inputs: val('ff-in').split(',').map(s=>s.trim()).filter(Boolean) })">Build Command</button>
    </section>

    <section id="tab-scaffold" class="card panel">
      <h2>Generate Starter UI Code</h2>
      <label>Design Mode
        <select id="sc-mode">
          <option value="cinematic-scroll">Cinematic Scroll (Shaastra / Slosh)</option>
          <option value="anti-ai-slop">Anti-AI-Slop (Crisp White/Editorial)</option>
          <option value="spatial-bento">Spatial Bento</option>
          <option value="interactive-3d">Interactive 3D Touch-Reveal</option>
        </select>
      </label>
      <label>Target Platform
        <select id="sc-target">
          <option value="web-html">Web (HTML/CSS/JS)</option>
          <option value="web-react">Web (React TSX)</option>
          <option value="android-compose">Android (Jetpack Compose)</option>
        </select>
      </label>
      <label>Brand Name<input id="sc-brand" value="MyBrand" /></label>
      <button class="primary" onclick="runApi('/api/scaffold', { mode: val('sc-mode'), target: val('sc-target'), brandName: val('sc-brand') })">Generate Code</button>
    </section>

    <section id="tab-asset" class="card panel">
      <h2>Generate Pixazo Free-Tier AI Asset</h2>
      <label>Subject<input id="as-subj" placeholder="e.g. sleek matte black electric scooter in studio light" /></label>
      <label>Design Mode
        <select id="as-mode">
          <option value="cinematic-scroll">Cinematic Scroll</option>
          <option value="anti-ai-slop">Anti-AI-Slop</option>
          <option value="interactive-3d">Interactive 3D</option>
        </select>
      </label>
      <button class="primary" onclick="runApi('/api/asset', { subject: val('as-subj'), mode: val('as-mode') })">Generate Image</button>
    </section>

    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h2 style="margin:0;">Output</h2>
        <button class="copy-btn" onclick="copyText(document.getElementById('out').textContent, this)">Copy Output</button>
      </div>
      <pre id="out">Select any tool above and tap Generate.</pre>
    </section>
  </main>

  <script>
    const val = (id) => document.getElementById(id).value;
    const out = document.getElementById('out');
    function showTab(name, btn) {
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.getElementById('tab-' + name).classList.add('active');
      btn.classList.add('active');
    }
    async function runGet(url) {
      out.textContent = 'Loading...';
      const r = await fetch(url);
      out.textContent = await r.text();
    }
    async function runApi(url, body) {
      out.textContent = 'Generating...';
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      out.textContent = await r.text();
    }
    function genStoryboard() {
      const product = val('st-product') || 'Product';
      const facts = val('st-facts').split(',').map(s=>s.trim()).filter(Boolean);
      const shots = val('st-shots').split(',').map(s=>s.trim()).filter(Boolean).map(title => ({
        name: title, durationSec: 5, cameraMove: 'Smooth dynamic tracking pan', productDetail: title, scrollStopTitle: title.toUpperCase()
      }));
      runApi('/api/storyboard', { productName: product, exactModel: product, targetRatios: ['16:9','9:16'], fixedProductFacts: facts.length ? facts : ['Exact real-world proportions'], shots });
    }
    function copyText(txt, btn) {
      navigator.clipboard?.writeText(txt);
      const orig = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => btn.textContent = orig, 1400);
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  setCors(req, res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const clientIp = getClientIp(req);
  const rate = rateLimiter.check(clientIp);
  res.setHeader("X-RateLimit-Remaining", String(rate.remaining));
  if (!rate.allowed) {
    sendJson(req, res, 429, { error: "Rate limit exceeded", retryAfterMs: rate.resetMs });
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const proto = (req.headers["x-forwarded-proto"] as string) || "http";
  const baseUrl = `${proto}://${req.headers.host || `localhost:${PORT}`}`;

  const oauth = getSharedOAuthProvider();

  try {
    // --- OAuth 2.1 Discovery, PRM, DCR, Authorize (PKCE S256), Token & Revoke ---
    if (
      (url.pathname === "/.well-known/oauth-protected-resource" ||
        url.pathname === "/.well-known/oauth-protected-resource/mcp") &&
      req.method === "GET"
    ) {
      sendJson(req, res, 200, oauth.getProtectedResourceMetadata(baseUrl));
      return;
    }

    if (
      (url.pathname === "/.well-known/oauth-authorization-server" ||
        url.pathname === "/.well-known/openid-configuration") &&
      req.method === "GET"
    ) {
      sendJson(req, res, 200, oauth.getAuthorizationServerMetadata(baseUrl));
      return;
    }

    if (url.pathname === "/oauth/register" && req.method === "POST") {
      try {
        const body = await readFormOrJsonBody(req);
        const registered = oauth.registerClient(body);
        sendJson(req, res, 201, registered);
      } catch (err: any) {
        sendJson(req, res, 400, { error: "invalid_client_metadata", error_description: err?.message });
      }
      return;
    }

    if (url.pathname === "/oauth/authorize" && req.method === "GET") {
      const clientId = url.searchParams.get("client_id") || "";
      const redirectUri = url.searchParams.get("redirect_uri") || "";
      const responseType = url.searchParams.get("response_type") || "";
      const codeChallenge = url.searchParams.get("code_challenge") || "";
      const codeChallengeMethod = url.searchParams.get("code_challenge_method") || "";
      const scope = url.searchParams.get("scope") || "mcp:read mcp:write";
      const state = url.searchParams.get("state") || "";
      const resource = url.searchParams.get("resource") || undefined;

      const client = await oauth.resolveClient(clientId);
      if (!client || !client.redirectUris.includes(redirectUri)) {
        sendJson(req, res, 400, { error: "invalid_client", error_description: "Unknown client_id or unregistered redirect_uri." });
        return;
      }
      if (responseType !== "code" || codeChallengeMethod !== "S256" || !codeChallenge) {
        sendJson(req, res, 400, { error: "invalid_request", error_description: "OAuth 2.1 requires response_type=code and PKCE S256." });
        return;
      }
      const validatedResource = oauth.validateResourceIndicator(resource, baseUrl);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        oauth.renderAuthorizePage({
          clientName: client.clientName,
          clientId,
          redirectUri,
          scope,
          state,
          codeChallenge,
          codeChallengeMethod,
          resource: validatedResource,
        })
      );
      return;
    }

    if (url.pathname === "/oauth/authorize" && req.method === "POST") {
      const body = await readFormOrJsonBody(req);
      const clientId = String(body.client_id || "");
      const redirectUri = String(body.redirect_uri || "");
      const codeChallenge = String(body.code_challenge || "");
      const codeChallengeMethod = String(body.code_challenge_method || "");
      const scope = String(body.scope || "mcp:read mcp:write");
      const state = String(body.state || "");
      const resource = body.resource ? String(body.resource) : undefined;
      const passphrase = String(body.passphrase || "");
      const subject = String(body.subject || "owner").trim().slice(0, 64) || "owner";
      const projectId = String(body.project_id || "").trim() || null;

      const client = await oauth.resolveClient(clientId);
      if (!client || !client.redirectUris.includes(redirectUri)) {
        sendJson(req, res, 400, { error: "invalid_client", error_description: "Invalid client_id or redirect_uri." });
        return;
      }
      const validatedResource = oauth.validateResourceIndicator(resource, baseUrl);
      if (!oauth.verifyPassphrase(passphrase)) {
        res.writeHead(401, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          oauth.renderAuthorizePage({
            clientName: client.clientName,
            clientId,
            redirectUri,
            scope,
            state,
            codeChallenge,
            codeChallengeMethod,
            resource: validatedResource,
            error: "Invalid Server Access Passphrase (MCP_AUTH_TOKEN).",
          })
        );
        return;
      }

      const code = oauth.issueAuthorizationCode({
        clientId,
        redirectUri,
        codeChallenge,
        codeChallengeMethod,
        resource: validatedResource,
        scope,
        subject,
        allowedProjectId: projectId,
      });

      const redir = new URL(redirectUri);
      redir.searchParams.set("code", code);
      if (state) redir.searchParams.set("state", state);
      res.writeHead(302, { Location: redir.toString() });
      res.end();
      return;
    }

    if (url.pathname === "/oauth/token" && req.method === "POST") {
      try {
        const body = await readFormOrJsonBody(req);
        let clientId = body.client_id ? String(body.client_id) : "";
        const basic = req.headers.authorization || "";
        if (!clientId && basic.startsWith("Basic ")) {
          const decoded = Buffer.from(basic.slice(6), "base64").toString("utf-8");
          const sep = decoded.indexOf(":");
          if (sep > 0) clientId = decoded.slice(0, sep);
        }

        const grantType = String(body.grant_type || "");
        if (grantType === "authorization_code") {
          const tokens = oauth.exchangeAuthorizationCode({
            code: String(body.code || ""),
            clientId,
            redirectUri: String(body.redirect_uri || ""),
            codeVerifier: String(body.code_verifier || ""),
            resource: body.resource ? String(body.resource) : undefined,
            baseUrl,
          });
          sendJson(req, res, 200, tokens);
          return;
        }
        if (grantType === "refresh_token") {
          const tokens = oauth.rotateRefreshToken({
            refreshToken: String(body.refresh_token || ""),
            clientId: clientId || undefined,
          });
          sendJson(req, res, 200, tokens);
          return;
        }
        sendJson(req, res, 400, { error: "unsupported_grant_type" });
      } catch (err: any) {
        sendJson(req, res, 400, { error: "invalid_grant", error_description: err?.message });
      }
      return;
    }

    if (url.pathname === "/oauth/revoke" && req.method === "POST") {
      const body = await readFormOrJsonBody(req);
      if (body.token) oauth.revokeToken(String(body.token));
      sendJson(req, res, 200, { revoked: true });
      return;
    }

    // --- Protected MCP, API & Dashboard Authentication ---
    let authCtx: AuthContext | null = null;
    if (url.pathname === "/mcp" || url.pathname.startsWith("/api/") || url.pathname === "/dashboard") {
      authCtx = authenticateRequest(req, baseUrl);
      if (!authCtx.authorized) {
        if (url.pathname === "/mcp") {
          res.setHeader("WWW-Authenticate", oauth.buildWwwAuthenticateHeader(baseUrl, "invalid_token"));
        }
        sendJson(req, res, authCtx.statusCode || 401, {
          error: "unauthorized",
          error_description: authCtx.reason,
        });
        return;
      }
    }

    if (url.pathname === "/health") {
      sendJson(req, res, 200, { ok: true, service: "universal-uiux-mcp", version: "2.4.0", mcpEndpoint: `${baseUrl}/mcp` });
      return;
    }

    if (url.pathname === "/mcp") {
      const body = req.method === "POST" ? await readFormOrJsonBody(req) : undefined;
      const mcp = createMcpServer({
        callerProjectId: authCtx?.allowedProjectId ?? null,
        actor: authCtx?.subject ?? "authenticated-client",
      });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on("close", () => {
        transport.close().catch(() => {});
        mcp.close().catch(() => {});
      });
      await mcp.connect(transport);
      await transport.handleRequest(req, res, body);
      return;
    }

    if (url.pathname === "/openapi.json") {
      sendJson(req, res, 200, buildOpenApiSpec(baseUrl));
      return;
    }

    if (url.pathname === "/skill") {
      const skillPath = path.resolve(__dirname, "..", "skills", "ai-product-video-website", "SKILL.md");
      const content = fs.existsSync(skillPath) ? fs.readFileSync(skillPath, "utf-8") : "SKILL.md not found";
      res.writeHead(200, { "Content-Type": "text/markdown; charset=utf-8" });
      res.end(content);
      return;
    }

    if (url.pathname === "/" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(getMobileStudioHtml(baseUrl));
      return;
    }

    if (url.pathname === "/dashboard" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Universal UI/UX MCP v2 Dashboard</title><style>body{font-family:system-ui,sans-serif;background:#fafafa;color:#18181b;margin:0;padding:20px;max-width:1100px;margin-inline:auto}h1{font-size:1.4rem}section{background:#fff;border:1px solid #e4e4e7;border-radius:12px;padding:16px;margin-top:14px}button,input{min-height:42px;padding:8px 12px;border-radius:8px;border:1px solid #d4d4d8;font:inherit}button{background:#18181b;color:#fff;cursor:pointer}pre{background:#09090b;color:#e4e4e7;padding:12px;border-radius:8px;overflow:auto;max-height:360px;font-size:12px}</style></head><body><h1>Universal UI/UX MCP v2.0 — Intelligence Dashboard</h1><p><a href="/">Studio</a> · <a href="/skill">SKILL.md</a> · <a href="/openapi.json">OpenAPI</a></p><section><h2>Natural-Language Command</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="cmd" style="flex:1;min-width:240px" placeholder="e.g. Study five free portfolio templates and learn their architecture"/><button onclick="runCmd()">Execute Command</button><button onclick="loadOverview()">Refresh Overview</button></div></section><section><h2>System Overview (Knowledge, Patterns, Proposals, Preferences, Benchmarks, Audit Logs)</h2><pre id="dash">Loading...</pre></section><script>const dash=document.getElementById('dash');async function loadOverview(){const r=await fetch('/api/dashboard/overview');dash.textContent=await r.text()}async function runCmd(){dash.textContent='Running...';const r=await fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:document.getElementById('cmd').value})});dash.textContent=await r.text()}loadOverview();</script></body></html>`);
      return;
    }

    if (url.pathname === "/api/dashboard/overview" && req.method === "GET") {
      const store = getSharedKnowledgeStore();
      const patterns = getSharedPatternLibrary();
      const prefs = getSharedPreferenceStore();
      sendJson(req, res, 200, {
        providersCount: listResearchProviders().length,
        knowledgeItems: store.exportKnowledge(null).items.length,
        patterns: patterns.searchPatterns({ limit: 20 }).length,
        pendingProposals: listProposals(store, "pending_review"),
        userPreferences: prefs.listPreferences({ enabledOnly: false }),
        learningGoals: prefs.listLearningGoals(),
        retrievalBenchmark: runRetrievalBenchmark(store, 3),
        recentAuditLogs: store.getAuditLogs(15),
      });
      return;
    }

    if (url.pathname === "/api/modes" && req.method === "GET") {
      sendJson(req, res, 200, Object.values(DESIGN_MODES));
      return;
    }

    if (url.pathname === "/api/limits" && req.method === "GET") {
      sendJson(req, res, 200, Object.values(GENERATOR_LIMITS));
      return;
    }

    if (url.pathname === "/api/knowledge/benchmark" && req.method === "GET") {
      sendJson(req, res, 200, runRetrievalBenchmark(getSharedKnowledgeStore(), 3));
      return;
    }

    if (req.method === "POST") {
      const body = await readFormOrJsonBody(req);
      if (url.pathname === "/api/template") {
        sendJson(req, res, 200, selectWebsiteTemplate(body));
        return;
      }
      if (url.pathname === "/api/design-system") {
        sendJson(req, res, 200, buildDesignSystemSpec({ mode: body.mode as DesignModeId, platform: body.platform || "both", brandName: body.brandName, accentColor: body.accentColor, brandTone: body.brandTone }));
        return;
      }
      if (url.pathname === "/api/scaffold") {
        const scaffold = generateScaffold(body);
        sendJson(req, res, 200, scaffold);
        return;
      }
      if (url.pathname === "/api/storyboard") {
        sendJson(req, res, 200, buildPromoStoryboard(body));
        return;
      }
      if (url.pathname === "/api/ffmpeg") {
        sendJson(req, res, 200, buildFfmpegCommands(body));
        return;
      }
      if (url.pathname === "/api/audit") {
        sendJson(req, res, 200, auditUiCode(body));
        return;
      }
      if (url.pathname === "/api/evaluate") {
        const store = getSharedKnowledgeStore();
        const profile = body.projectId ? store.getProjectProfile(body.projectId) : null;
        sendJson(req, res, 200, evaluateUiLayered({ code: body.code, mode: body.mode, platform: body.platform || "web", projectProfile: profile, browserTelemetry: body.browserTelemetry }));
        return;
      }
      if (url.pathname === "/api/knowledge/retrieve") {
        sendJson(req, res, 200, getSharedKnowledgeStore().retrieveHybrid(body));
        return;
      }
      if (url.pathname === "/api/command") {
        const resCmd = await executeCommand({
          command: body.command,
          store: getSharedKnowledgeStore(),
          patterns: getSharedPatternLibrary(),
          prefs: getSharedPreferenceStore(),
          liveFetch: Boolean(body.liveFetch),
        });
        sendJson(req, res, 200, resCmd);
        return;
      }
      if (url.pathname === "/api/proposals/review") {
        sendJson(req, res, 200, reviewKnowledgeProposal(getSharedKnowledgeStore(), body));
        return;
      }
      if (url.pathname === "/api/knowledge/rollback") {
        sendJson(req, res, 200, getSharedKnowledgeStore().rollbackToSnapshot(body.snapshotVersion, body.actor || "dashboard"));
        return;
      }
      if (url.pathname === "/api/asset") {
        sendJson(req, res, 200, await generatePixazoAssetWithFallback(body));
        return;
      }
      if (url.pathname === "/api/video") {
        sendJson(req, res, 200, await generateLtxVideo(body));
        return;
      }
    }

    sendJson(req, res, 404, { error: "Not found" });
  } catch (err: any) {
    sendJson(req, res, 500, { error: err?.message || String(err) });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`universal-uiux-mcp cloud server listening on 0.0.0.0:${PORT}`);
});
