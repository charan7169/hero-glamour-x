export type WebsiteType =
  | "scroll-video-showcase"
  | "saas-landing"
  | "3d-interactive"
  | "portfolio-agency"
  | "ecommerce-product"
  | "dashboard-app";

export interface TemplateRecommendation {
  websiteType: WebsiteType;
  recommendedMode: "anti-ai-slop" | "cinematic-scroll" | "spatial-bento" | "interactive-3d";
  hostingModel: "standard-static" | "free-dynamic";
  architectureSummary: string;
  freeTemplateSources: { name: string; url: string; why: string }[];
  antiMistakeRules: string[];
  responsiveVideoHtmlSnippet?: string;
}

const TEMPLATE_CATALOG: Record<WebsiteType, Omit<TemplateRecommendation, "responsiveVideoHtmlSnippet">> = {
  "scroll-video-showcase": {
    websiteType: "scroll-video-showcase",
    recommendedMode: "cinematic-scroll",
    hostingModel: "standard-static",
    architectureSummary:
      "Single-file zero-framework HTML5/CSS/JS scroll-driven stop-machine over H.264 +faststart video (-g 24), deployed on Render/Cloudflare/Vercel static CDN with Cache-Control headers.",
    freeTemplateSources: [
      {
        name: "Shaastra-Inspired Scroll Video Engine (Built-in)",
        url: "uiux://modes (cinematic-scroll)",
        why: "Zero-dependency fixed viewport video stage, discrete scroll-stop machine, mobile hamburger drawer, and adaptive aspect-ratio scaling.",
      },
      {
        name: "GSAP ScrollTrigger Free Community",
        url: "https://gsap.com/docs/v3/Plugins/ScrollTrigger/",
        why: "Free for standard commercial sites; ideal when scrubbing frames or pinning sections.",
      },
      {
        name: "Lenis Smooth Scroll",
        url: "https://github.com/darkroomengineering/lenis",
        why: "Lightweight MIT-licensed smooth scroll inertia.",
      },
    ],
    antiMistakeRules: [
      "Header MUST have z-index >= 85 and video layer MUST have pointer-events: none so top links never get blocked.",
      "Serve dual orientation sources (<source media='(orientation: portrait)'>) OR use upper-stage object-fit: contain in portrait so side-on products never crop.",
      "All interactive buttons/swatches/nav pills MUST be >= 44px tap targets on mobile.",
      "Keep all copy in HTML/CSS overlays (opacity 1 on active stop); NEVER burn text into AI video frames.",
      "Use single source of truth for stop totals (TOTAL = STOPS.length) across overlays and pagers.",
    ],
  },
  "saas-landing": {
    websiteType: "saas-landing",
    recommendedMode: "anti-ai-slop",
    hostingModel: "standard-static",
    architectureSummary:
      "Clean editorial white/tinted-neutral canvas, crisp 1px hairline borders, bento feature grid, and subtle micro-interactions without neon-purple gradients.",
    freeTemplateSources: [
      {
        name: "Cruip Open / Mosaic Lite (MIT)",
        url: "https://github.com/cruip",
        why: "Production-grade free Tailwind & Next.js SaaS templates with clean typography.",
      },
      {
        name: "Shadcn/ui + Tailwind v4 Blocks",
        url: "https://ui.shadcn.com/blocks",
        why: "Accessible, copy-paste standard components with zero lock-in.",
      },
      {
        name: "Astro Starlight / Landing Themes",
        url: "https://astro.build/themes/",
        why: "Ultra-fast zero-JS static output with optional dynamic islands.",
      },
    ],
    antiMistakeRules: [
      "Avoid generic purple-pink gradients, floating 3D blobs, and repetitive 3-card emoji rows.",
      "Stick to 1 primary accent color + crisp neutral ink/surface tokens.",
      "Add scroll-margin-top on anchored sections when using a sticky/fixed header.",
    ],
  },
  "3d-interactive": {
    websiteType: "3d-interactive",
    recommendedMode: "interactive-3d",
    hostingModel: "free-dynamic",
    architectureSummary:
      "Pointer/touch-reactive WebGL/Three.js canvas or CSS 3D perspective stage paired with clean HUD typography and graceful low-power fallback.",
    freeTemplateSources: [
      {
        name: "Three.js + React Three Fiber (MIT)",
        url: "https://docs.pmnd.rs/react-three-fiber",
        why: "Best free ecosystem for interactive 3D scenes, touch-reveal shaders, and GLTF models.",
      },
      {
        name: "Codrops Interactive WebGL Demos",
        url: "https://tympanus.net/codrops/",
        why: "Free experimental touch-reveal, distortion, and shader-driven hero patterns.",
      },
    ],
    antiMistakeRules: [
      "Set touch-action: none only on the interactive 3D canvas; keep page scroll accessible.",
      "Provide a reduced-motion / low-GPU fallback so mobile devices stay at 60fps.",
    ],
  },
  "portfolio-agency": {
    websiteType: "portfolio-agency",
    recommendedMode: "spatial-bento",
    hostingModel: "standard-static",
    architectureSummary:
      "Asymmetric Swiss-grid typography, modular bento case-study cards, and smooth page transitions.",
    freeTemplateSources: [
      {
        name: "HTML5 UP (CCA 3.0)",
        url: "https://html5up.net/",
        why: "Reliable, lightweight static HTML/CSS templates ready for custom branding.",
      },
      {
        name: "Astro Portfolio Themes",
        url: "https://astro.build/themes/?categories%5B%5D=portfolio",
        why: "Fast static builds with view transitions.",
      },
    ],
    antiMistakeRules: [
      "Keep navigation persistent and visible on both desktop and mobile (hamburger drawer <= 960px).",
      "Ensure images have explicit aspect-ratio and never clip headlines.",
    ],
  },
  "ecommerce-product": {
    websiteType: "ecommerce-product",
    recommendedMode: "cinematic-scroll",
    hostingModel: "free-dynamic",
    architectureSummary:
      "Hero product showcase + interactive variant/colorway configurator + live price/EMI calculator + lightweight reservation/cart flow.",
    freeTemplateSources: [
      {
        name: "Hero Glamour X Configurator Pattern (Built-in)",
        url: "uiux://modes (cinematic-scroll)",
        why: "Includes variant/colorway preview switcher, active selected state, and localStorage persistence.",
      },
      {
        name: "Medusa / Next.js Commerce Starter (MIT)",
        url: "https://github.com/vercel/commerce",
        why: "Free full-stack commerce storefront when real checkout/CMS is needed.",
      },
    ],
    antiMistakeRules: [
      "Always show a real product photo/render updating with the selected colorway swatch.",
      "Selected color swatches and trim buttons must show a clear active ring/border.",
      "If it is a concept/demo site, include a clear disclaimer that it is not affiliated with the brand.",
    ],
  },
  "dashboard-app": {
    websiteType: "dashboard-app",
    recommendedMode: "anti-ai-slop",
    hostingModel: "free-dynamic",
    architectureSummary:
      "Dense data-first layout with collapsible sidebar, keyboard shortcuts, clean tabular numbers, and dark/light token parity.",
    freeTemplateSources: [
      {
        name: "Shadcn/ui Dashboard + TanStack Table",
        url: "https://ui.shadcn.com/examples/dashboard",
        why: "Industry-standard accessible dashboard primitives.",
      },
      {
        name: "Tremor Raw (Apache-2.0)",
        url: "https://tremor.so/",
        why: "Clean charts and KPI blocks without AI-slop glow.",
      },
    ],
    antiMistakeRules: [
      "Use tabular-nums for all live counters, prices, and metrics.",
      "Maintain >= 4.5:1 contrast on all muted labels and table headers.",
    ],
  },
};

export function selectWebsiteTemplate(input: {
  prompt: string;
  websiteType?: WebsiteType;
  dynamicPreference?: "free-dynamic" | "standard-static" | "auto";
  brandName?: string;
  includeVideoSnippet?: boolean;
}): TemplateRecommendation {
  const lower = input.prompt.toLowerCase();
  let detectedType: WebsiteType = input.websiteType ?? "saas-landing";

  if (!input.websiteType) {
    if (/(scroll|video|film|promo|racing|bike|car|showcase|shaastra|product launch)/i.test(lower)) {
      detectedType = "scroll-video-showcase";
    } else if (/(3d|igloo|webgl|touch|interactive|shader|three)/i.test(lower)) {
      detectedType = "3d-interactive";
    } else if (/(shop|store|ecommerce|buy|cart|book|configurator|variant|price)/i.test(lower)) {
      detectedType = "ecommerce-product";
    } else if (/(dashboard|analytics|admin|crm|panel|metrics)/i.test(lower)) {
      detectedType = "dashboard-app";
    } else if (/(portfolio|agency|studio|resume|personal)/i.test(lower)) {
      detectedType = "portfolio-agency";
    }
  }

  const base = TEMPLATE_CATALOG[detectedType];
  const hostingModel =
    input.dynamicPreference && input.dynamicPreference !== "auto"
      ? input.dynamicPreference
      : base.hostingModel;

  const snippet =
    input.includeVideoSnippet || detectedType === "scroll-video-showcase" || detectedType === "ecommerce-product"
      ? `<!-- Dual-Orientation Responsive Hero Video (Desktop 16:9 + Mobile 9:16) -->
<video id="hero-video" muted playsinline preload="auto" style="pointer-events:none;width:100%;height:100%;object-fit:cover;">
  <source src="assets/hero-portrait-916.mp4" type="video/mp4" media="(orientation: portrait)" />
  <source src="assets/hero-landscape-169.mp4" type="video/mp4" />
</video>
<!-- Fallback if only 16:9 exists: use html[data-aspect="portrait"] .video-stack { top: 3.75rem; height: 50dvh; } with video { object-fit: contain; } -->`
      : undefined;

  return {
    ...base,
    hostingModel,
    responsiveVideoHtmlSnippet: snippet,
  };
}
