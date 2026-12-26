export interface CuratedIndividualReference {
  url: string;
  title: string;
  provider: string;
  resourceType: "complete-template" | "starter-project" | "component-library" | "technical-demo" | "inspiration-only";
  license: string;
  industries: string[];
  techniques: string[];
  notes: string;
}

export const INDIVIDUAL_REFERENCES: CuratedIndividualReference[] = [
  {
    url: "https://threejs.org/examples/#webgl_animation_skinning_blending",
    title: "Three.js WebGL Animation & Blending Demo",
    provider: "threejs-examples",
    resourceType: "technical-demo",
    license: "MIT",
    industries: ["music-artist", "motorcycle-bike", "physical-product"],
    techniques: ["webgl", "threejs", "3d", "animation"],
    notes: "Official MIT-licensed Three.js animation example demonstrating smooth state blending.",
  },
  {
    url: "https://threejs.org/examples/#webgl_postprocessing_unreal_bloom",
    title: "Three.js Postprocessing Bloom Pipeline",
    provider: "threejs-examples",
    resourceType: "technical-demo",
    license: "MIT",
    industries: ["music-artist", "physical-product", "editorial-portfolio"],
    techniques: ["webgl", "threejs", "shader", "postprocessing", "3d"],
    notes: "Selective bloom render pass reference for cinematic lighting accents.",
  },
  {
    url: "https://r3f.docs.pmnd.rs/getting-started/examples",
    title: "React Three Fiber Curated 3D Examples",
    provider: "r3f-docs",
    resourceType: "starter-project",
    license: "MIT",
    industries: ["physical-product", "motorcycle-bike", "music-artist", "editorial-portfolio"],
    techniques: ["r3f", "react", "threejs", "webgl", "3d", "scroll"],
    notes: "Official React Three Fiber starter examples including scroll-linked scenes and camera rigs.",
  },
  {
    url: "https://gsap.com/docs/v3/Plugins/ScrollTrigger/",
    title: "GSAP ScrollTrigger Documentation & Demos",
    provider: "gsap-docs",
    resourceType: "technical-demo",
    license: "GSAP Standard No-Charge License",
    industries: ["motorcycle-bike", "music-artist", "gym-fitness", "editorial-portfolio"],
    techniques: ["gsap", "scroll", "scrolltrigger", "pinned", "timeline", "scrub"],
    notes: "Authoritative reference for pinned scroll narratives, scrub timelines, and reverse-scroll continuity.",
  },
  {
    url: "https://github.com/darkroomengineering/lenis",
    title: "Lenis Smooth Scroll Engine",
    provider: "github",
    resourceType: "component-library",
    license: "MIT",
    industries: ["music-artist", "motorcycle-bike", "editorial-portfolio", "physical-product"],
    techniques: ["scroll", "smooth-scroll", "lenis", "motion"],
    notes: "Lightweight open-source smooth-scroll library used widely in award-winning creative portfolios.",
  },
  {
    url: "https://html5up.net/editorial",
    title: "HTML5 UP — Editorial Template",
    provider: "html5up",
    resourceType: "complete-template",
    license: "CCA 3.0",
    industries: ["voice-artist", "editorial-portfolio", "healthcare-trust"],
    techniques: ["editorial", "responsive", "static", "portfolio"],
    notes: "Clean responsive editorial starter template with clear sidebar navigation (credit required).",
  },
  {
    url: "https://html5up.net/dimension",
    title: "HTML5 UP — Dimension One-Page Template",
    provider: "html5up",
    resourceType: "complete-template",
    license: "CCA 3.0",
    industries: ["voice-artist", "music-artist", "editorial-portfolio"],
    techniques: ["one-page", "modal", "portfolio", "minimal"],
    notes: "Atmospheric one-page showcase with modal panels and minimal typography (credit required).",
  },
  {
    url: "https://www.reactbits.dev/text-animations/split-text",
    title: "React Bits — Split Text Reveal Component",
    provider: "react-bits",
    resourceType: "component-library",
    license: "MIT",
    industries: ["music-artist", "editorial-portfolio", "gym-fitness", "saas-tech"],
    techniques: ["kinetic-typography", "typography", "text", "animation", "react"],
    notes: "Accessible split-text entrance component suitable for hero introductions.",
  },
  {
    url: "https://www.reactbits.dev/backgrounds/aurora",
    title: "React Bits — Shader Aurora Background",
    provider: "react-bits",
    resourceType: "component-library",
    license: "MIT",
    industries: ["music-artist", "saas-tech"],
    techniques: ["shader", "webgl", "glsl", "background", "3d"],
    notes: "Lightweight WebGL shader background — use with reduced-motion fallback and contrast check.",
  },
  {
    url: "https://ui.shadcn.com/docs/components/carousel",
    title: "shadcn/ui — Accessible Carousel Component",
    provider: "shadcn",
    resourceType: "component-library",
    license: "MIT",
    industries: ["physical-product", "music-artist", "motorcycle-bike", "gym-fitness"],
    techniques: ["carousel", "gallery", "horizontal", "accessibility", "react"],
    notes: "Keyboard-accessible horizontal gallery/carousel primitive built on Embla.",
  },
];

export function findIndividualReferences(query: string, limit = 6): CuratedIndividualReference[] {
  const q = query.toLowerCase();
  const tokens = q.replace(/[^a-z0-9\s-]+/g, " ").split(/\s+/).filter((t) => t.length >= 2);
  return INDIVIDUAL_REFERENCES.map((ref) => {
    const hay = `${ref.title} ${ref.resourceType} ${ref.industries.join(" ")} ${ref.techniques.join(" ")} ${ref.notes}`.toLowerCase();
    const score = tokens.reduce((sum, t) => sum + (hay.includes(t) ? 1 : 0), 0);
    return { ref, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.ref);
}
