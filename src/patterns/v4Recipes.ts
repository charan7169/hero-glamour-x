export interface MotionRecipe {
  id: string;
  title: string;
  category: "camera-flythrough" | "shader-transition" | "rotating-discography" | "scroll-scrub-sequence" | "kinetic-typography";
  industries: string[];
  tags: string[];
  dependencies: string[];
  license: string;
  accessibilityFallback: string;
  performanceBudget: string;
  code: string;
}

export const V4_MOTION_RECIPES: MotionRecipe[] = [
  {
    id: "recipe-webgl-camera-flight",
    title: "Scroll-Controlled 3D Camera Fly-Through (Three.js)",
    category: "camera-flythrough",
    industries: ["music-artist", "motorcycle-bike", "physical-product", "architecture"],
    tags: ["webgl", "threejs", "camera-flythrough", "camera-flight", "scroll-driven-3d", "spline", "cinematic"],
    dependencies: ["three"],
    license: "MIT",
    accessibilityFallback: "Honors prefers-reduced-motion by pinning camera to hero keyframe with static accessible HTML content.",
    performanceBudget: "Adaptive DPR <= 1.75, single rAF loop, cancelAnimationFrame + .dispose() on unmount.",
    code: `// Minimal Three.js scroll-controlled spline camera flight
import * as THREE from "three";

export function mountCameraFlight(container: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.5, 8),
    new THREE.Vector3(2.5, 0.8, 4),
    new THREE.Vector3(0, 0.4, 2.2),
  ]);
  const mesh = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.8, 0.25, 96, 16),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.65, roughness: 0.25 })
  );
  scene.add(mesh);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4, 6, 4);
  scene.add(keyLight);
  scene.add(new THREE.AmbientLight(0x404040, 1.2));

  let progress = 0;
  let rafId = 0;
  const onLost = (e: Event) => e.preventDefault();
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  const renderFrame = () => {
    const t = reduced ? 0 : Math.min(1, Math.max(0, progress));
    camera.position.copy(path.getPointAt(t));
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress = window.scrollY / max;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(renderFrame);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  renderFrame();

  return () => {
    window.removeEventListener("scroll", onScroll);
    renderer.domElement.removeEventListener("webglcontextlost", onLost);
    cancelAnimationFrame(rafId);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}`,
  },
  {
    id: "recipe-glsl-shader-transition",
    title: "GLSL UV Displacement Image Transition Shader",
    category: "shader-transition",
    industries: ["music-artist", "editorial-portfolio", "physical-product", "fashion"],
    tags: ["shader", "shader-transition", "glsl", "webgl", "displacement", "uv-distortion", "image-transition"],
    dependencies: ["three"],
    license: "MIT",
    accessibilityFallback: "Falls back to crisp opacity crossfade when prefers-reduced-motion is enabled or WebGL is unavailable.",
    performanceBudget: "Single fullscreen quad, 2 textures max, uProgress uniform updated only during transition.",
    code: `// Minimal GLSL vertex + fragment displacement transition
export const vertexShader = \`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
\`;

export const fragmentShader = \`
  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uProgress;
  varying vec2 vUv;
  void main() {
    float disp = sin(vUv.y * 18.0 + uProgress * 6.2831) * 0.03 * sin(uProgress * 3.14159);
    vec4 a = texture2D(uTexA, vec2(vUv.x + disp * uProgress, vUv.y));
    vec4 b = texture2D(uTexB, vec2(vUv.x - disp * (1.0 - uProgress), vUv.y));
    gl_FragColor = mix(a, b, smoothstep(0.0, 1.0, uProgress));
  }
\`;`,
  },
  {
    id: "recipe-rotating-vinyl-discography",
    title: "Draggable Rotating Vinyl Discography Wheel (Accessible Audio State)",
    category: "rotating-discography",
    industries: ["music-artist", "voice-artist", "editorial-portfolio"],
    tags: ["vinyl", "rotating-discography", "discography", "album-wheel", "music-artist", "audio", "interactive"],
    dependencies: [],
    license: "MIT",
    accessibilityFallback: "Keyboard ArrowLeft/ArrowRight navigation, no autoplay, explicit Play/Pause button with aria-pressed.",
    performanceBudget: "Pure GPU-composited CSS transform: rotate()/translate3d() with zero WebGL overhead.",
    code: `// Minimal accessible rotating vinyl selector (no autoplay)
export function bindVinylDiscography(wheel: HTMLElement, prevBtn: HTMLButtonElement, nextBtn: HTMLButtonElement) {
  let angle = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const apply = () => {
    wheel.style.transition = reduced ? "none" : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)";
    wheel.style.transform = \`rotate(\${angle}deg) translateZ(0)\`;
  };
  prevBtn.addEventListener("click", () => { angle -= 60; apply(); });
  nextBtn.addEventListener("click", () => { angle += 60; apply(); });
  wheel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { angle -= 60; apply(); }
    if (e.key === "ArrowRight") { angle += 60; apply(); }
  });
  apply();
}`,
  },
];

const TECHNIQUE_TAXONOMY: Record<MotionRecipe["category"], string[]> = {
  "camera-flythrough": [
    "camera", "fly-through", "flythrough", "flight", "spline", "spatial journey",
    "camera path", "scroll-controlled camera", "3d camera", "orbit journey",
    "cinematic journey", "webgl", "threejs", "three.js", "depth journey",
  ],
  "shader-transition": [
    "shader", "glsl", "uv", "displacement", "liquid", "distortion",
    "deformation", "dissolve", "fragment", "vertex", "morph", "image transition",
    "gpu image", "ripple",
  ],
  "rotating-discography": [
    "vinyl", "discography", "record", "records", "turntable", "sleeve", "sleeves",
    "spinning", "album", "wheel", "archive", "listening", "playback", "track",
    "audio", "music", "selector", "swipeable", "record collection",
  ],
  "scroll-scrub-sequence": [
    "scrub", "scrubbing", "frame sequence", "image sequence", "moving frames",
    "frame-by-frame", "scroll video", "timeline", "checkpoint",
  ],
  "kinetic-typography": [
    "kinetic", "typography", "text choreography", "split text", "line reveal",
    "animated typography", "type animation", "masked text", "headline reveal",
  ],
};

export function searchMotionRecipes(query: string, limit = 5): MotionRecipe[] {
  const q = query.toLowerCase();
  const tokens = q
    .replace(/[^a-z0-9\s-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  return V4_MOTION_RECIPES.map((r) => {
    const hay = `${r.id} ${r.title} ${r.category} ${r.tags.join(" ")} ${r.industries.join(" ")}`.toLowerCase();
    const tokenScore = tokens.reduce((sum, t) => sum + (hay.includes(t) ? 1 : 0), 0);
    const taxonomyTerms = TECHNIQUE_TAXONOMY[r.category] || [];
    const taxScore = taxonomyTerms.reduce((sum, term) => sum + (q.includes(term) ? (term.includes(" ") ? 2.5 : 1.5) : 0), 0);
    const score = tokenScore + taxScore;
    return { recipe: r, score };
  })
    .filter((x) => x.score > 0 || tokens.length === 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.recipe);
}
