import test from "node:test";
import assert from "node:assert/strict";

const { KnowledgeStore } = await import("../dist/knowledge/store.js");
const { evaluateUiLayered } = await import("../dist/evaluation/layeredEvaluator.js");
const { generateVideoStoryScript } = await import("../dist/creative/domainIntelligence.js");

test("V2.5 P1: Unrelated query abstains cleanly instead of returning random UI/UX hits", async () => {
  const store = new KnowledgeStore(":memory:");
  const res = await store.retrieveHybridWithAbstentionAsync({
    query: "quasars and ancient trilobite fossil taxonomy XK29",
  });
  assert.equal(res.abstained, true, `Expected abstained=true, got hits=${res.hits.length}`);
  assert.equal(res.hits.length, 0);
  store.close();
});

test("V2.5 P3: CSS AST evaluator catches fixed-width overflow, removed outline, excessive blur, and infinite animation", () => {
  const poorHtml = `<!doctype html><html><head><style>
    .wrap { width: 900px; color: #888888; background: #999999; }
    button:focus { outline: none; }
    .glass { backdrop-filter: blur(40px); animation: pulse 1s infinite; }
  </style></head><body><main class="wrap"><div class="glass"><button>Go</button></div></main></body></html>`;

  const res = evaluateUiLayered({ code: poorHtml, mode: "anti-ai-slop", platform: "web" });
  const rules = new Set(res.findings.map((f) => f.rule));
  assert.ok(rules.has("fixed-width-mobile-overflow"), "Should detect fixed-width-mobile-overflow");
  assert.ok(rules.has("focus-outline-removed"), "Should detect focus-outline-removed");
  assert.ok(rules.has("excessive-backdrop-blur"), "Should detect excessive-backdrop-blur");
  assert.ok(rules.has("infinite-animation-no-reduced-motion"), "Should detect infinite-animation-no-reduced-motion");
  assert.ok(rules.has("low-color-contrast"), "Should detect low-color-contrast");
});

test("V2.5 P5: Domain-smart video story script tailors direction and scenes by task type", () => {
  const voice = generateVideoStoryScript({ brief: "Portfolio website for a commercial voice artist", brandName: "Aarav VO" });
  const gym = generateVideoStoryScript({ brief: "Strength training gym membership and coaching", brandName: "IronCore" });
  const bike = generateVideoStoryScript({ brief: "Sporty 125cc motorcycle showcase with racing film", brandName: "Hero Glamour X" });
  const prod = generateVideoStoryScript({ brief: "Minimalist titanium watch ecommerce launch", brandName: "Chronos" });

  assert.equal(voice.detectedDomain, "voice-artist");
  assert.equal(gym.detectedDomain, "gym-fitness");
  assert.equal(bike.detectedDomain, "motorcycle-bike");
  assert.equal(prod.detectedDomain, "physical-product");

  assert.notDeepEqual(voice.visualDirection.palette, bike.visualDirection.palette);
  assert.ok(voice.scenes.length >= 3);
  assert.ok(bike.scenes.length >= 4);
  assert.ok(bike.scenes.every((s) => s.voiceoverScript && s.cameraMove && s.scrollStopTitle));
  assert.ok(!voice.scenes[0].voiceoverScript.includes("Open with a resonant"), "Should return actual speakable narration, not writing instructions");

  const exact30 = generateVideoStoryScript({ brief: "Sporty 125cc motorcycle showcase", brandName: "Hero Glamour X", totalDurationSec: 30 });
  assert.equal(exact30.totalDurationSec, 30, "Sum of scene durations must match requested totalDurationSec exactly");
  assert.equal(exact30.scenes.reduce((acc, s) => acc + s.durationSec, 0), 30);
});
