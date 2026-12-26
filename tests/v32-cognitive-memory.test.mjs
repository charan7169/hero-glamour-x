import test from "node:test";
import assert from "node:assert/strict";

const { KnowledgeStore } = await import("../dist/knowledge/store.js");
const { CognitiveMemoryEngine } = await import("../dist/knowledge/cognitiveMemory.js");

test("V3.2 Cognitive Memory: reflection persists episodic + negative memory without auto-promoting", () => {
  const store = new KnowledgeStore(":memory:");
  const cog = new CognitiveMemoryEngine(store);

  const res = cog.recordReflection({
    projectId: "proj-test",
    requested: "Motorcycle scroll video hero",
    approach: "Fixed fullscreen video layer behind sticky header",
    worked: "Desktop 16:9 scrubbed smoothly",
    failed: "Header clicks blocked by video z-index on desktop",
    evidence: "Playwright click intercept check",
    isGeneralizable: true,
  });

  assert.equal(res.autoPromoted, false);
  assert.ok(res.episodicId);
  assert.ok(res.negativeId);

  const negSame = cog.listNegativeMemories("motorcycle-bike", 5, "proj-test");
  assert.ok(negSame.length >= 1, "Should retrieve stored negative memory for owning project");
  assert.ok(negSame[0].content.includes("Header clicks blocked by video z-index on desktop"), "Should preserve complete untruncated failure details");

  const negOther = cog.listNegativeMemories("motorcycle-bike", 5, "proj-unrelated");
  assert.equal(negOther.length, 0, "Project-specific negative memory MUST NOT leak into unrelated projectId");

  const negGlobal = cog.listNegativeMemories("motorcycle-bike", 5, null);
  assert.equal(negGlobal.length, 0, "Project-specific negative memory MUST NOT leak into global queries");
  store.close();
});

test("V3.2 Knowledge Gap Detection: identifies covered vs missing domain & surfaces negative reminders", async () => {
  const store = new KnowledgeStore(":memory:");
  const cog = new CognitiveMemoryEngine(store);

  const covered = await cog.detectKnowledgeGaps("voice artist audio portfolio with playable reels");
  assert.equal(covered.coverageStatus, "covered");
  assert.equal(covered.recommendedAction, "answer-from-knowledge");

  const missing = await cog.detectKnowledgeGaps("underwater submarine sonar telemetry interface");
  assert.equal(missing.recommendedAction, "conduct-research");

  const metrics = cog.getMaturityMetrics();
  assert.ok(metrics.memoryLayers.semantic >= 15);
  assert.equal(metrics.guarantees.autoPromoteUnverified, false);
  store.close();
});
