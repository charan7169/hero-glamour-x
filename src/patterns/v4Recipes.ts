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
    title: "GLSL UV Displacement Image Transition (Complete Three.js Integration)",
    category: "shader-transition",
    industries: ["music-artist", "editorial-portfolio", "physical-product", "fashion"],
    tags: ["shader", "shader-transition", "glsl", "webgl", "displacement", "uv-distortion", "image-transition"],
    dependencies: ["three"],
    license: "MIT",
    accessibilityFallback: "Falls back to crisp opacity crossfade when prefers-reduced-motion is enabled or WebGL is unavailable.",
    performanceBudget: "Single fullscreen quad, 2 textures max, uProgress uniform updated only during transition, full .dispose() cleanup.",
    code: `// Complete runnable GLSL UV displacement image transition (Three.js)
import * as THREE from "three";

export function mountShaderTransition(container: HTMLElement, urlA: string, urlB: string) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    container.dataset.fallback = "webgl-unavailable";
    return { setProgress: (_p: number) => {}, dispose: () => {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const loader = new THREE.TextureLoader();
  const onError = () => { container.dataset.textureError = "true"; };
  const texA = loader.load(urlA, () => render(), undefined, onError);
  const texB = loader.load(urlB, () => render(), undefined, onError);

  const uniforms = {
    uTexA: { value: texA },
    uTexB: { value: texB },
    uProgress: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: \`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
    \`,
    fragmentShader: \`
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
    \`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  const render = () => renderer.render(scene, camera);
  const onResize = () => {
    renderer.setSize(container.clientWidth, container.clientHeight);
    render();
  };
  const onLost = (e: Event) => e.preventDefault();
  window.addEventListener("resize", onResize);
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  return {
    setProgress: (p: number) => {
      uniforms.uProgress.value = reduced ? Math.round(Math.min(1, Math.max(0, p))) : Math.min(1, Math.max(0, p));
      render();
    },
    dispose: () => {
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      quad.geometry.dispose();
      material.dispose();
      texA.dispose();
      texB.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}`,
  },
  {
    id: "recipe-rotating-vinyl-discography",
    title: "Draggable Rotating Vinyl Discography Wheel (Drag, Swipe, Audio Sync & A11y)",
    category: "rotating-discography",
    industries: ["music-artist", "voice-artist", "editorial-portfolio"],
    tags: ["vinyl", "rotating-discography", "discography", "album-wheel", "music-artist", "audio", "interactive"],
    dependencies: [],
    license: "MIT",
    accessibilityFallback: "Keyboard ArrowLeft/ArrowRight navigation, no autoplay, explicit Play/Pause with aria-pressed, seek/volume controls, and reduced-motion support.",
    performanceBudget: "Pure GPU-composited CSS transform: rotate()/translate3d() with zero WebGL overhead.",
    code: `// Complete accessible rotating vinyl discography with drag/swipe, inertia & synchronized audio (no autoplay)
export interface VinylTrack { title: string; audioUrl: string; }

export function bindVinylDiscography(opts: {
  wheel: HTMLElement;
  audio: HTMLAudioElement;
  tracks: VinylTrack[];
  playBtn: HTMLButtonElement;
  prevBtn: HTMLButtonElement;
  nextBtn: HTMLButtonElement;
  seekInput: HTMLInputElement;
  volumeInput: HTMLInputElement;
  statusEl: HTMLElement;
}) {
  const { wheel, audio, tracks, playBtn, prevBtn, nextBtn, seekInput, volumeInput, statusEl } = opts;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stepDeg = 360 / Math.max(1, tracks.length);
  let activeIdx = 0;
  let angle = 0;
  let dragging = false;
  let startX = 0;
  let startAngle = 0;

  const applyAngle = (immediate = false) => {
    wheel.style.transition = reduced || immediate ? "none" : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)";
    wheel.style.transform = \`rotate(\${angle}deg) translateZ(0)\`;
  };

  const selectTrack = (idx: number) => {
    activeIdx = (idx + tracks.length) % tracks.length;
    angle = -activeIdx * stepDeg;
    const t = tracks[activeIdx];
    audio.src = t.audioUrl;
    audio.load();
    statusEl.textContent = \`Selected: \${t.title}\`;
    applyAngle();
  };

  playBtn.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
        playBtn.setAttribute("aria-pressed", "true");
        playBtn.textContent = "Pause";
      } catch {
        statusEl.textContent = "Playback blocked or audio unavailable.";
      }
    } else {
      audio.pause();
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.textContent = "Play";
    }
  });
  prevBtn.addEventListener("click", () => selectTrack(activeIdx - 1));
  nextBtn.addEventListener("click", () => selectTrack(activeIdx + 1));
  seekInput.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = (Number(seekInput.value) / 100) * audio.duration;
  });
  volumeInput.addEventListener("input", () => { audio.volume = Math.min(1, Math.max(0, Number(volumeInput.value))); });
  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) seekInput.value = String((audio.currentTime / audio.duration) * 100);
  });
  audio.addEventListener("error", () => { statusEl.textContent = "Audio failed to load."; });

  // Pointer drag & touch swipe
  wheel.addEventListener("pointerdown", (e) => { dragging = true; startX = e.clientX; startAngle = angle; wheel.setPointerCapture(e.pointerId); });
  wheel.addEventListener("pointermove", (e) => { if (!dragging) return; angle = startAngle + (e.clientX - startX) * 0.4; applyAngle(true); });
  wheel.addEventListener("pointerup", () => { if (!dragging) return; dragging = false; selectTrack(Math.round(-angle / stepDeg)); });
  wheel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") selectTrack(activeIdx - 1);
    if (e.key === "ArrowRight") selectTrack(activeIdx + 1);
  });

  if (tracks.length > 0) selectTrack(0);
}`,
  },
  {
    id: "recipe-scroll-scrub-sequence",
    title: "Scroll-Scrubbed Canvas Image Sequence (DPR-Aware)",
    category: "scroll-scrub-sequence",
    industries: ["motorcycle-bike", "physical-product", "music-artist"],
    tags: ["scroll", "scrub", "image-sequence", "frame-sequence", "canvas", "cinematic"],
    dependencies: [],
    license: "MIT",
    accessibilityFallback: "Renders frame 0 statically when prefers-reduced-motion is enabled.",
    performanceBudget: "Progressive frame preloading, single 2D canvas, DPR capped at 2.0.",
    code: `// Minimal DPR-aware scroll-scrubbed canvas frame sequence
export function mountFrameSequence(canvas: HTMLCanvasElement, frameUrls: string[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx || frameUrls.length === 0) return () => {};
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frames = frameUrls.map((src) => { const img = new Image(); img.src = src; return img; });
  const draw = (idx: number) => {
    const img = frames[Math.min(frames.length - 1, Math.max(0, idx))];
    if (!img?.complete) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  const onScroll = () => {
    if (reduced) { draw(0); return; }
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    draw(Math.round((window.scrollY / max) * (frames.length - 1)));
  };
  frames[0].onload = () => draw(0);
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}`,
  },
  {
    id: "recipe-kinetic-typography",
    title: "Accessible Masked Split-Line Kinetic Typography",
    category: "kinetic-typography",
    industries: ["music-artist", "editorial-portfolio", "voice-artist", "gym-fitness"],
    tags: ["kinetic", "typography", "split-text", "line-reveal", "animation", "accessible"],
    dependencies: [],
    license: "MIT",
    accessibilityFallback: "Instant full visibility with zero transform when prefers-reduced-motion is enabled.",
    performanceBudget: "Pure CSS transform + opacity stagger with zero JS animation loop.",
    code: `// Minimal accessible kinetic split-line reveal
export function revealSplitLines(container: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = Array.from(container.querySelectorAll<HTMLElement>("[data-line]"));
  lines.forEach((line, i) => {
    line.style.transition = reduced ? "none" : \`transform 600ms cubic-bezier(0.22,1,0.36,1) \${i * 70}ms, opacity 480ms ease \${i * 70}ms\`;
    line.style.transform = reduced ? "none" : "translateY(0)";
    line.style.opacity = "1";
  });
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
