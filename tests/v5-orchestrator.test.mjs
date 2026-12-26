import test from "node:test";
import assert from "node:assert/strict";

const { KnowledgeStore } = await import("../dist/knowledge/store.js");
const { getAiProviderStatus, HostReasoningOrchestrator } = await import("../dist/ai/orchestrator.js");

test("V5.0 AI Orchestrator defaults to zero-cost host-assisted mode with no silent paid fallback", () => {
  const status = getAiProviderStatus();
  assert.equal(status.defaultProvider, "host-assisted");
  assert.equal(status.zeroAdditionalCostMode, true);
  assert.equal(status.silentPaidFallback, false);
  assert.ok(status.providers.some((p) => p.id === "host-assisted" && p.configured));
  assert.ok(status.providers.some((p) => p.id === "deterministic-fallback" && p.configured));
});

test("V5.0 Host Reasoning Protocol creates task with recipes and stores submitted result as unverified", async () => {
  const store = new KnowledgeStore(":memory:");
  const orch = new HostReasoningOrchestrator(store);

  const task = await orch.createTask({
    objective: "music artist rotating vinyl discography with shader transition",
    taskType: "creative-direction",
    projectId: "proj-v5-test",
  });
  assert.equal(task.status, "pending");
  assert.ok(task.availableRecipeIds.includes("recipe-rotating-vinyl-discography"));

  const sub = orch.submitResult({
    taskId: task.taskId,
    submittedBy: "chatgpt-6.2-sol",
    result: { concept: "Nocturne Vinyl Stage" },
    callerProjectId: "proj-v5-test",
  });
  assert.equal(sub.status, "submitted_unverified");
  assert.equal(sub.autoPromoted, false);

  assert.throws(
    () => orch.submitResult({ taskId: task.taskId, submittedBy: "other", result: {}, callerProjectId: "proj-other" }),
    /Unauthorized cross-project access/i
  );
  store.close();
});
