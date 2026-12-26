import test from "node:test";
import assert from "node:assert/strict";

const { selectRenderingTechnology, directCinematicExperience } = await import("../dist/creative/cinematicEngine.js");

test("V5.1 Rendering Decision Engine chooses appropriate lightweight vs WebGL tech", () => {
  assert.equal(selectRenderingTechnology("healthcare clinic appointment booking").selected, "semantic-html-css");
  assert.equal(selectRenderingTechnology("interactive particle silhouette dispersion").selected, "canvas-2d");
  assert.equal(selectRenderingTechnology("96-frame image sequence product spin").selected, "image-sequence");
  assert.equal(selectRenderingTechnology("motorcycle scroll-video promo film").selected, "video-assisted");
  assert.equal(selectRenderingTechnology("Three.js WebGL camera flight with GLSL shader").selected, "threejs-webgl");
});

test("V5.1 directCinematicExperience produces worldBible, storyboard, and assetManifest", () => {
  const out = directCinematicExperience({
    brief: "digital museum exhibition with interactive particle artifact dispersion",
    brandName: "Echoes Lab",
  });
  assert.equal(out.renderingDecision.selected, "canvas-2d");
  assert.ok(out.worldBible.consistencyRules.length >= 2);
  assert.equal(out.storyboard.length, 3);
  assert.ok(out.assetManifest.length >= 3);
});
