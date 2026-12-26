import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { KnowledgeStore } from "../dist/knowledge/store.js";
import { PatternLibrary } from "../dist/patterns/library.js";
import { UserPreferenceStore } from "../dist/preferences/store.js";
import { WorkflowEngine } from "../dist/commands/workflowEngine.js";
import { proposeKnowledgeUpdate, reviewKnowledgeProposal } from "../dist/evolution/pipeline.js";
import { runDesignExperiment } from "../dist/lab/experimentLab.js";
import {
  redactDeep,
  verifyBearerOrApiKey,
  getClientIp,
  isPrivateOrReservedIp,
  validateExternalUrlWithDns,
} from "../dist/security/guard.js";

test("V2.1 Regression: Cross-project knowledge collision impossible & authorization enforced", () => {
  const store = new KnowledgeStore(":memory:");
  try {
    const pA = proposeKnowledgeUpdate(store, {
      itemId: "shared-header-rule",
      action: "add",
      outcomeType: "verified_outcome",
      category: "project-requirement",
      epistemicType: "project-specific",
      title: "Project A Header",
      content: "Project A uses alabaster light header.",
      tags: ["header"],
      sourceUrl: "internal://a",
      provenance: "human-review",
      projectId: "proj-A",
    });
    const pB = proposeKnowledgeUpdate(store, {
      itemId: "shared-header-rule",
      action: "add",
      outcomeType: "verified_outcome",
      category: "project-requirement",
      epistemicType: "project-specific",
      title: "Project B Header",
      content: "Project B uses obsidian dark header.",
      tags: ["header"],
      sourceUrl: "internal://b",
      provenance: "human-review",
      projectId: "proj-B",
    });

    reviewKnowledgeProposal(store, { proposalId: pA.proposal.id, decision: "approve", reviewer: "arch" });
    reviewKnowledgeProposal(store, { proposalId: pB.proposal.id, decision: "approve", reviewer: "arch" });

    const hitsA = store.retrieveHybrid({ query: "Project Header", projectId: "proj-A", callerProjectId: "proj-A", topK: 5 });
    const hitsB = store.retrieveHybrid({ query: "Project Header", projectId: "proj-B", callerProjectId: "proj-B", topK: 5 });

    assert.ok(hitsA.some((h) => h.item.title === "Project A Header"));
    assert.equal(hitsA.some((h) => h.item.title === "Project B Header"), false);
    assert.ok(hitsB.some((h) => h.item.title === "Project B Header"));
    assert.equal(hitsB.some((h) => h.item.title === "Project A Header"), false);

    assert.throws(
      () => store.retrieveHybrid({ query: "Header", projectId: "proj-B", callerProjectId: "proj-A" }),
      /Unauthorized cross-project access/
    );
  } finally {
    store.close();
  }
});

test("V2.1 Regression: Failed patterns excluded from production retrieval + recursive secret redaction", () => {
  const store = new KnowledgeStore(":memory:");
  const patterns = new PatternLibrary(store);
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "uiux-failpat-"));

  try {
    // Deliberately flawed experiment -> saved as failed
    const failed = runDesignExperiment({
      store,
      patterns,
      name: "broken-div-button",
      category: "mobile-interactions",
      mode: "anti-ai-slop",
      workspaceRoot: tmpRoot,
      code: `<div onclick="go()">Broken</div><img src="x.png">`,
    });
    assert.equal(failed.passed, false);

    // Production search MUST exclude failed patterns
    const prodHits = patterns.searchPatterns({ query: "broken-div-button" });
    assert.equal(prodHits.some((p) => p.id === "exp-broken-div-button"), false);

    // Explicit includeUnverified: true can still inspect it for lessons learned
    const debugHits = patterns.searchPatterns({ query: "broken-div-button", includeUnverified: true });
    assert.ok(debugHits.some((p) => p.id === "exp-broken-div-button" && p.validationStatus === "failed"));

    // Recursive redaction across nested objects/arrays
    const nested = redactDeep({
      tags: ["hf_AbCdEfGhIjKlMnOpQrStUvWxYz", "ok"],
      meta: { pixazo: "a55bdeec9ea2438a913c7a4b6c565945" },
    });
    assert.ok(nested.redactedCount >= 2);
    assert.equal(JSON.stringify(nested.value).includes("hf_AbCdEf"), false);
    assert.equal(JSON.stringify(nested.value).includes("a55bdeec9ea2"), false);
  } finally {
    store.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("V2.1 Security: Fail-closed auth, spoofed X-Forwarded-For protection, IPv4-mapped IPv6 SSRF", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevToken = process.env.MCP_AUTH_TOKEN;
  const prevAllowLocal = process.env.ALLOW_UNAUTHENTICATED_LOCAL;
  const prevTrustProxy = process.env.TRUST_PROXY;

  try {
    delete process.env.MCP_AUTH_TOKEN;
    delete process.env.ALLOW_UNAUTHENTICATED_LOCAL;
    process.env.NODE_ENV = "production";
    const failClosed = verifyBearerOrApiKey({ headers: {} });
    assert.equal(failClosed.authorized, false);
    assert.equal(failClosed.statusCode, 503);

    process.env.TRUST_PROXY = "false";
    const spoofedIp = getClientIp({
      headers: { "x-forwarded-for": "9.9.9.9" },
      socket: { remoteAddress: "198.51.100.42" },
    });
    assert.equal(spoofedIp, "198.51.100.42");

    assert.equal(isPrivateOrReservedIp("::ffff:127.0.0.1"), true);
    assert.equal(isPrivateOrReservedIp("100.64.0.1"), true);
    assert.equal(isPrivateOrReservedIp("8.8.8.8"), false);
    await assert.rejects(() => validateExternalUrlWithDns("http://localhost:3000/mcp"), /SSRF protection blocked/);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevToken) process.env.MCP_AUTH_TOKEN = prevToken; else delete process.env.MCP_AUTH_TOKEN;
    if (prevAllowLocal) process.env.ALLOW_UNAUTHENTICATED_LOCAL = prevAllowLocal; else delete process.env.ALLOW_UNAUTHENTICATED_LOCAL;
    if (prevTrustProxy) process.env.TRUST_PROXY = prevTrustProxy; else delete process.env.TRUST_PROXY;
  }
});

test("V2.1 Held-out Semantic RAG: paraphrased queries, chunking, and irrelevant-query abstention", async () => {
  const store = new KnowledgeStore(":memory:");
  try {
    const ingested = await store.ingestChunkedDocument({
      baseId: "heldout-kinetic-type",
      category: "pattern",
      epistemicType: "universal",
      title: "Staggered Kinetic Typography Transitions",
      documentText: "Split headlines into line masks and animate transform translateY and opacity inside requestAnimationFrame. Always honour prefers-reduced-motion so screen readers and vestibular-sensitive visitors see static crisp headings immediately.",
      tags: ["typography", "motion", "reduced-motion"],
      sourceUrl: "https://developer.mozilla.org/",
      provenance: "MDN Web Docs",
      license: "MIT",
      validationStatus: "trusted",
    });
    assert.ok(ingested.chunkCount >= 1);

    // Paraphrased query using synonyms ("font", "legibility", "luminance")
    const para = store.retrieveHybridWithAbstention({
      query: "font readability luminance ratio for visually impaired users",
      topK: 3,
    });
    assert.equal(para.abstained, false);
    assert.ok(para.hits.length >= 1);

    // Completely irrelevant query MUST abstain
    const irrel = store.retrieveHybridWithAbstention({
      query: "sourdough bread fermentation temperature yeast",
      topK: 3,
      minRelevanceThreshold: 0.2,
    });
    assert.equal(irrel.abstained, true);
    assert.equal(irrel.hits.length, 0);
  } finally {
    store.close();
  }
});

test("Section 9 End-to-End Acceptance: Real Playwright learning workflow + server restart + isolation", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "uiux-e2e-"));
  const dbPath = path.join(tmpDir, "e2e.sqlite");
  let learnedTitle = "";
  let screenshots = [];

  // Phase 1: Execute full 12-step learning workflow with real Playwright browser execution
  {
    const store1 = new KnowledgeStore(dbPath);
    const patterns1 = new PatternLibrary(store1);
    const prefs1 = new UserPreferenceStore(store1);
    const wf1 = new WorkflowEngine(store1, patterns1, prefs1);

    // Seed private unrelated project data to prove isolation
    const priv = proposeKnowledgeUpdate(store1, {
      action: "add",
      outcomeType: "verified_outcome",
      category: "project-requirement",
      epistemicType: "project-specific",
      title: "Secret Project X Blueprint",
      content: "Private Secret Project X details must remain isolated.",
      tags: ["secret"],
      sourceUrl: "internal://priv",
      provenance: "human-review",
      projectId: "proj-private",
    });
    reviewKnowledgeProposal(store1, { proposalId: priv.proposal.id, decision: "approve", reviewer: "lead" });

    const job = await wf1.executeLearningWorkflow({
      command: "Learn kinetic split-line scroll choreography for editorial artist websites.",
      liveFetch: false,
      autoApproveVerified: true,
      patternCategory: "kinetic-typography",
      expectedInteractions: ["scroll", "reduced-motion"],
      prototypeHtml: `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Kinetic Split-Line Editorial</title><style>*{box-sizing:border-box;margin:0;padding:0}body{background:#faf9f6;color:#141413;font-family:Georgia,serif;min-height:220dvh}header{position:sticky;top:0;z-index:80;display:flex;justify-content:space-between;align-items:center;padding:14px 24px;background:rgba(250,249,246,.94);border-bottom:1px solid rgba(20,20,19,.12)}a.pill{min-height:44px;min-width:44px;padding:0 16px;display:inline-flex;align-items:center;border:1px solid #141413;border-radius:999px;color:#141413;text-decoration:none}main{max-width:960px;margin:0 auto;padding:64px 24px}.line-mask{overflow:hidden;display:block}.line-inner{display:block;font-size:clamp(2.1rem,6vw,4.6rem);line-height:1.04;animation:revealLine 700ms ease both;transition:transform 180ms ease-out}@keyframes revealLine{from{transform:translateY(105%);opacity:0}to{transform:translateY(0);opacity:1}}@media (prefers-reduced-motion:reduce){.line-inner{animation:none!important;transition:none!important;transform:none!important;opacity:1!important}}</style></head><body><header><strong>MONOGRAPH</strong><a class="pill" href="#notes">Notes</a></header><main><h1><span class="line-mask"><span class="line-inner" data-scroll-target>Editorial Rhythm</span></span></h1><section id="notes"><p>Kinetic split-line editorial choreography.</p></section></main><script>const target=document.querySelector('[data-scroll-target]');window.addEventListener('scroll',()=>{const p=Math.min(1,window.scrollY/Math.max(1,document.documentElement.scrollHeight-window.innerHeight));document.documentElement.setAttribute('data-scroll-progress',p.toFixed(3));if(target&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){target.style.transform='translate3d('+(p*28).toFixed(1)+'px,0,0)';}},{passive:true});</script></body></html>`,
    });

    assert.equal(job.status, "completed");
    assert.equal(job.logs.length, 12);
    assert.equal(job.result.experimentRuntimeVerified, true, "Playwright must execute and verify the prototype");
    screenshots = job.result.screenshots;
    assert.equal(screenshots.length, 3, "Expected desktop, tablet, and mobile Playwright screenshots");
    for (const shot of screenshots) {
      assert.equal(fs.existsSync(shot), true, `Missing screenshot ${shot}`);
    }
    learnedTitle = job.result.verifiedRetrievableCount >= 1 ? "editorial artist" : "";
    store1.close();
  }

  // Phase 2: Simulated server restart — new KnowledgeStore on same SQLite file
  {
    const store2 = new KnowledgeStore(dbPath);
    const hits = store2.retrieveHybrid({
      query: `kinetic split-line scroll choreography ${learnedTitle}`,
      topK: 3,
      projectId: null,
    });
    assert.ok(hits.some((h) => /kinetic split-line/i.test(h.item.content)));
    assert.equal(hits.some((h) => h.item.projectId === "proj-private"), false);

    // Fresh project can retrieve global learned knowledge without seeing proj-private
    const freshHits = store2.retrieveHybrid({
      query: "kinetic split-line scroll choreography",
      topK: 3,
      projectId: "proj-fresh",
      callerProjectId: "proj-fresh",
    });
    assert.ok(freshHits.length >= 1);
    assert.equal(freshHits.some((h) => h.item.projectId === "proj-private"), false);
    store2.close();
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
