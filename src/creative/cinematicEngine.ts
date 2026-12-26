import { classifyDomainIntent } from "../knowledge/domainClassifier.js";

export type RenderingTech =
  | "semantic-html-css"
  | "canvas-2d"
  | "image-sequence"
  | "gsap-scrolltrigger"
  | "video-assisted"
  | "threejs-webgl"
  | "hybrid-canvas-webgl";

export interface RenderingDecision {
  selected: RenderingTech;
  rationale: string;
  simplerAlternativeConsidered: string;
  computationalCost: "low" | "medium" | "high";
  mobileStrategy: string;
  reducedMotionFallback: string;
}

export function selectRenderingTechnology(brief: string): RenderingDecision {
  const q = brief.toLowerCase();

  // CIN-FIX-001: Detect explicit negative constraints (including optional articles a/an/the) so prohibited tech is never selected
  const forbidWebgl = /\b(no|without|avoid|not|exclude|disable)\s+(?:a\s+|an\s+|the\s+)?(3d|webgl|three\.?js|gltf|glb|shaders?|3d\s+models?)\b/.test(q);
  const forbidVideo = /\b(no|without|avoid|not|exclude)\s+(?:a\s+|an\s+|the\s+)?(video|footage|film|time-?lapse)\b/.test(q);
  const forbidCanvas = /\b(no|without|avoid|not|exclude)\s+(?:a\s+|an\s+|the\s+)?(canvas|canvas\s*2d|particles?)\b/.test(q);

  if (!forbidWebgl && /\b(3d|webgl|three\.?js|gltf|glb|camera\s*flight|spline|shader|glsl|exploded\s*3d)\b/.test(q)) {
    return {
      selected: "threejs-webgl",
      rationale: "Brief requires real-time 3D geometry, camera paths, or GLSL shader transitions without prohibiting WebGL/3D.",
      simplerAlternativeConsidered: "Canvas 2D / CSS transforms (insufficient for true 3D perspective and custom shaders).",
      computationalCost: "high",
      mobileStrategy: "Cap DPR at 1.75, lazy-load geometry, suspend rAF offscreen, and provide static poster fallback.",
      reducedMotionFallback: "Pin camera to hero keyframe and replace continuous motion with crisp opacity crossfades.",
    };
  }
  if (!forbidCanvas && /\b(canvas\s*2d|particles?|grain|dispersion|scatter|reassembl\w*|silhouettes?|waveform)\b/.test(q)) {
    return {
      selected: "canvas-2d",
      rationale: forbidWebgl
        ? "WebGL/3D explicitly excluded by brief; Canvas 2D delivers interactive particle dispersion and reassembly cleanly."
        : "Particle dispersion and waveforms achieve high visual impact with much lower GPU overhead than full WebGL.",
      simplerAlternativeConsidered: "SVG/DOM nodes (degrades rapidly past ~150 animated particles).",
      computationalCost: "medium",
      mobileStrategy: "Scale particle count by viewport width and cap DPR at 2.0.",
      reducedMotionFallback: "Render static composed silhouette without continuous particle drift.",
    };
  }
  if (/\b(frame\s*sequence|image\s*sequence|96-frame|scrub.*photo|product\s*spin)\b/.test(q)) {
    return {
      selected: "image-sequence",
      rationale: "Progressive image-sequence scrubbing delivers photorealistic continuity with deterministic reverse scrolling.",
      simplerAlternativeConsidered: "MP4 video scrubbing (keyframe decoding can stutter on mobile Safari/Chrome).",
      computationalCost: "medium",
      mobileStrategy: "Serve compressed WebP frames, preload hero frame first, lazy-load remaining sequence.",
      reducedMotionFallback: "Display keyframe 0 statically with accessible chapter text.",
    };
  }
  // CIN-FIX-002: Recognize time-lapse, prerecorded footage, documentary footage, film sequences
  if (!forbidVideo && /\b(video|time-?lapse|prerecorded|pre-recorded|footage|film\s*sequence|promo\s*film|track\s*launch|scroll-video|cinematic\s*film)\b/.test(q)) {
    return {
      selected: "video-assisted",
      rationale: "Pre-rendered video / time-lapse footage delivers authentic cinematography with accessible captions and controls at low GPU cost.",
      simplerAlternativeConsidered: "Three.js real-time scene (unnecessarily expensive for prerecorded or time-lapse footage).",
      computationalCost: "low",
      mobileStrategy: "Provide H.264 yuv420p MP4 with -movflags +faststart, poster image, VTT captions, and manual play/pause.",
      reducedMotionFallback: "Show high-resolution poster frames per chapter with accessible transcript/captions.",
    };
  }
  return {
    selected: "semantic-html-css",
    rationale: "Content-first clarity, instant load, and WCAG 2.2 AA accessibility beat unnecessary 3D overhead for this brief.",
    simplerAlternativeConsidered: "WebGL/Canvas (would add bundle weight and battery drain without serving the brief).",
    computationalCost: "low",
    mobileStrategy: "Fluid clamp() typography, CSS Grid, and >= 44px touch targets.",
    reducedMotionFallback: "Disable non-essential transitions via @media (prefers-reduced-motion: reduce).",
  };
}

export function directCinematicExperience(params: {
  brief: string;
  brandName?: string;
  ideology?: string;
}) {
  const signal = classifyDomainIntent(params.brief);
  const brand = params.brandName || "Original Experience";
  const rendering = selectRenderingTechnology(params.brief);

  const worldBible = {
    worldTitle: `${brand} — ${signal.domain === "general" ? "Atmospheric Digital Space" : `${signal.domain.replace(/-/g, " ")} Universe`}`,
    ideology: params.ideology || (rendering.selected === "semantic-html-css" ? "Editorial Minimalism" : "Cinematic Environmental Storytelling"),
    narrativePremise: `Visitors enter the authentic world of ${brand}, progressing chapter by chapter from atmosphere to interaction to action.`,
    lightingAndMaterial: rendering.selected === "threejs-webgl"
      ? "Directional key light + subtle rim light, restrained PBR roughness contrast."
      : "Cohesive photographic lighting direction with consistent tonal grading across plates.",
    consistencyRules: [
      "Maintain consistent camera perspective, lighting direction, and color temperature across adjacent chapters.",
      "Keep sticky navigation above full-bleed media layers with pointer-events: none on background wrappers.",
      "Never introduce unverified product specs, fake audience counts, or copied proprietary branding.",
    ],
  };

  const storyboard = [
    {
      sceneId: "scene-01-arrival",
      narrativePurpose: "Establish atmosphere and unmistakable brand identity immediately.",
      layers: { foreground: "Crisp display title + subtle scroll cue", midground: "Hero subject plate or 3D focal object", background: "Atmospheric depth plate" },
      cameraMovement: "Slow settling reveal (zero forced scroll hijack).",
      entryTransition: "Immediate legible poster -> gentle 480ms settle",
      exitTransition: "Continuous cross-fade / scroll-linked depth shift",
      renderingTechnique: rendering.selected,
      mobileAlternative: "Portrait-safe center framing with >= 44px interactive controls.",
      reducedMotionAlternative: "Static hero frame with full text immediately visible.",
      acceptanceCriteria: ["LCP <= 2500ms", "Zero horizontal overflow at 390px", "H1 legible immediately"],
    },
    {
      sceneId: "scene-02-signature-interaction",
      narrativePurpose: "Deliver the brief's signature interactive moment.",
      layers: { foreground: "Concise chapter caption & accessible controls", midground: "Interactive artifact, product, discography, or canvas", background: "Muted supporting environment" },
      cameraMovement: "Scroll- or pointer-coupled progression with full reverse continuity.",
      entryTransition: "Depth-matched handoff from scene-01",
      exitTransition: "Graceful settle into scene-03",
      renderingTechnique: rendering.selected,
      mobileAlternative: "Touch-drag/swipe controls with keyboard ArrowLeft/ArrowRight parity.",
      reducedMotionAlternative: "Discrete chapter buttons instead of continuous scrub animation.",
      acceptanceCriteria: ["scrollAnimationResponded or interaction verified", "Keyboard accessible"],
    },
    {
      sceneId: "scene-03-action-and-close",
      narrativePurpose: "Convert interest with clear, honest next steps.",
      layers: { foreground: "Clean CTA, verified specs/credits, contact or booking form", midground: "Calm grounded visual anchor", background: "Quiet tonal surface" },
      cameraMovement: "Locked stable frame for frictionless reading and tapping.",
      entryTransition: "Gentle opacity settle",
      exitTransition: "Footer with clear provenance",
      renderingTechnique: "semantic-html-css",
      mobileAlternative: "Single-column full-width inputs with >= 44px tap targets.",
      reducedMotionAlternative: "Instant visibility with zero motion.",
      acceptanceCriteria: ["WCAG 2.2 AA contrast >= 4.5:1", "No unverified claims"],
    },
  ];

  const assetManifest = [
    { assetType: "hero-plate", aspectRatio: "16:9 & 9:16", format: "webp", loadingPriority: "high", licenseStatus: "requires-authorized-source" },
    { assetType: "chapter-environment-plates", aspectRatio: "16:9", format: "webp", loadingPriority: "lazy", licenseStatus: "requires-authorized-source" },
    { assetType: "signature-interactive-asset", aspectRatio: "1:1 or glTF", format: rendering.selected === "threejs-webgl" ? "glb" : "webp", loadingPriority: "medium", licenseStatus: "requires-authorized-source" },
  ];

  return {
    detectedDomain: signal.domain,
    generationMode: "deterministic-fallback" as const,
    hostReasoningBrief: {
      role: "Primary Creative Director (Host AI)",
      instruction: `Replace or refine this deterministic baseline using host AI reasoning for "${brand}". Produce a brief-specific, variable-length storyboard (not forced to 3 scenes) and scene-linked asset manifest. Avoid generic dark-mode/bento defaults unless justified by the worldBible.`,
      brief: params.brief,
      requiredOutputs: [
        "originalWorldBible (concept, emotionalProgression, motifs, materialSystem, lightingDirection, typographyIdentity)",
        "variableLengthStoryboard (array of 2..N scenes tailored to the brief narrative)",
        "sceneSpecificRenderingDecisions (respecting explicit negative constraints)",
        "sceneLinkedAssetManifest (dimensions, aspectRatio, format, compression, loadingPriority, licenseStatus)",
      ],
      submissionContract: {
        step1: "Call create_host_reasoning_task with taskType='creative-direction' and this brief.",
        step2: "Generate the original direction matching requiredOutputs using host AI reasoning.",
        step3: "Call submit_host_reasoning_result with taskId and your structured JSON (stored as submitted_unverified).",
      },
    },
    worldBible,
    renderingDecision: rendering,
    storyboard,
    assetManifest,
  };
}
