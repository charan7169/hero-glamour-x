import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { KnowledgeStore } from "../dist/knowledge/store.js";
import { PatternLibrary } from "../dist/patterns/library.js";
import { UserPreferenceStore } from "../dist/preferences/store.js";
import { WorkflowEngine } from "../dist/commands/workflowEngine.js";
import { evaluateUiLayered } from "../dist/evaluation/layeredEvaluator.js";

function make384Vec(seed) {
  const v = new Float32Array(384);
  for (let i = 0; i < 384; i++) {
    v[i] = Math.sin((i + 1) * seed);
  }
  let norm = 0;
  for (let i = 0; i < 384; i++) norm += v[i] * v[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < 384; i++) v[i] /= norm;
  return v;
}

test("V2.4 Regression 1: 384-d stored embeddings retrieve with non-zero semantic score", async () => {
  const store = new KnowledgeStore(":memory:");
  try {
    const vec384 = make384Vec(0.37);
    const now = new Date().toISOString();
    store.upsertWithEmbedding(
      {
        id: "neural-384-item",
        version: 1,
        category: "pattern",
        epistemicType: "universal",
        title: "Anisotropic Shader Reflection",
        content: "Use tangent-space anisotropic highlights for brushed aluminum surfaces.",
        tags: ["shader", "webgl"],
        sourceUrl: "https://threejs.org/",
        provenance: "verified-browser-audit",
        license: "MIT",
        credibilityScore: 0.92,
        confidence: 0.92,
        validationStatus: "trusted",
        projectId: null,
        contentHash: "hash-384-test",
        createdAt: now,
        updatedAt: now,
      },
      vec384,
      "Xenova/all-MiniLM-L6-v2"
    );

    const res = await store.retrieveHybridWithAbstentionAsync(
      { query: "brushed metal specular shader", topK: 5 },
      async () => ({ vector: make384Vec(0.37), modelId: "Xenova/all-MiniLM-L6-v2", dimensions: 384, provider: "test-384" })
    );

    const hit = res.hits.find((h) => h.item.id === "neural-384-item");
    assert.ok(hit, "Expected 384-d item to be retrieved");
    assert.ok(hit.semanticScore > 0.95, `Expected semanticScore > 0.95, got ${hit.semanticScore}`);
    assert.equal(res.activeEmbeddingDim, 384);
  } finally {
    store.close();
  }
});

test("V2.4 Regression 2: Snapshot & rollback preserves exact 384-d vector and metadata", () => {
  const store = new KnowledgeStore(":memory:");
  try {
    const vec384 = make384Vec(0.73);
    const now = new Date().toISOString();
    store.upsertWithEmbedding(
      {
        id: "snap-384-item",
        version: 1,
        category: "pattern",
        epistemicType: "universal",
        title: "Preserved 384-d Vector",
        content: "Snapshot must preserve exact 384-dimensional Float32Array.",
        tags: ["rag", "snapshot"],
        sourceUrl: "internal://test",
        provenance: "verified-browser-audit",
        license: "MIT",
        credibilityScore: 0.9,
        confidence: 0.9,
        validationStatus: "trusted",
        projectId: null,
        contentHash: "hash-snap-384",
        createdAt: now,
        updatedAt: now,
      },
      vec384,
      "Xenova/all-MiniLM-L6-v2"
    );

    const snapId = store.createSnapshot("Before mutation");
    // Mutate DB then roll back
    store.getRawDb().prepare("DELETE FROM knowledge_items WHERE id = ?").run("snap-384-item");
    store.rollbackToSnapshot(snapId, "qa-tester");

    const row = store
      .getRawDb()
      .prepare("SELECT embedding_model, embedding_dim, embedding_blob FROM knowledge_items WHERE id = ?")
      .get("snap-384-item");

    assert.ok(row);
    assert.equal(row.embedding_model, "Xenova/all-MiniLM-L6-v2");
    assert.equal(row.embedding_dim, 384);
    assert.equal(row.embedding_blob.byteLength, 384 * 4);
  } finally {
    store.close();
  }
});

test("V2.4 Regression 3: Honest awaiting_implementation when prototypeHtml omitted + anti-spoofing telemetry", async () => {
  const store = new KnowledgeStore(":memory:");
  const patterns = new PatternLibrary(store);
  const prefs = new UserPreferenceStore(store);
  const wf = new WorkflowEngine(store, patterns, prefs);

  try {
    const job = await wf.executeLearningWorkflow({
      command: "Learn spatial audio visualizer shader",
      liveFetch: false,
      autoApproveVerified: true,
    });
    assert.equal(job.status, "awaiting_implementation");
    assert.equal(job.result.awaitingImplementation, true);

    // Caller-supplied fake screenshot path must NOT grant runtimeVerified
    const spoofEval = evaluateUiLayered({
      code: "<main><h1>Test</h1></main>",
      mode: "anti-ai-slop",
      platform: "web",
      browserTelemetry: {
        testedViewports: ["1440x900"],
        screenshotPaths: [path.join(os.tmpdir(), "nonexistent-fake-shot.png")],
      },
    });
    assert.equal(spoofEval.coverage.runtimeVerified, false);
    assert.ok(spoofEval.compositeScore <= 88);
  } finally {
    store.close();
  }
});
