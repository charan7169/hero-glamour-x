import test from "node:test";
import assert from "node:assert/strict";

const { selectRenderingTechnology, directCinematicExperience } = await import("../dist/creative/cinematicEngine.js");

test("V5.1 Rendering Decision Engine chooses appropriate lightweight vs WebGL tech", () => {
  assert.equal(selectRenderingTechnology("healthcare clinic appointment booking").selected, "semantic-html-css");
  assert.equal(selectRenderingTechnology("interactive particle silhouette dispersion").selected, "canvas-2d");
  assert.equal(selectRenderingTechnology("96-frame image sequence product spin").selected, "image-sequence");
  assert.equal(selectRenderingTechnology("motorcycle scroll-video promo film").selected, "video-assisted");
  assert.equal(selectRenderingTechnology("Three.js WebGL camera flight with GLSL shader").selected, "threejs-webgl");
  // CIN-FIX-001: negation-aware rendering selection
  assert.equal(
    selectRenderingTechnology("A coastal salt-making heritage museum. Visitors disperse crystalline silhouettes into particles and reconstruct them; no 3D models. Quiet documentary, accessible touch.").selected,
    "canvas-2d"
  );
  // CIN-FIX-002: time-lapse / prerecorded footage detection
  assert.equal(
    selectRenderingTechnology("Botanical research exhibition with a cinematic prerecorded time-lapse of seed germination and readable scientific captions.").selected,
    "video-assisted"
  );
  // Independent audit regressions: article negation & explicit Canvas 2D
  assert.equal(
    selectRenderingTechnology("Not a video: a static editorial archive.").selected,
    "semantic-html-css"
  );
  assert.equal(
    selectRenderingTechnology("A museum of lost weaving traditions: visitors scatter and reassemble flat thread silhouettes using Canvas 2D, without 3D models. Include readable oral history transcripts and no autoplay.").selected,
    "canvas-2d"
  );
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
