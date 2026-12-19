export type DesignModeId =
  | "anti-ai-slop"
  | "cinematic-scroll"
  | "spatial-bento"
  | "interactive-3d";

export type PlatformTarget = "web" | "android" | "both";

export interface DesignModeSpec {
  id: DesignModeId;
  name: string;
  tagline: string;
  references: string[];
  philosophy: string;
  idealFor: string[];
  surfaces: {
    background: string;
    backgroundGradient: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    textPrimary: string;
    textSecondary: string;
    defaultAccent: string;
  };
  typography: {
    webDisplay: string;
    webBody: string;
    webMono: string;
    androidDisplay: string;
    androidBody: string;
    scaleRatio: string;
    trackingDisplay: string;
  };
  motion: {
    easing: string;
    durationMs: { micro: number; transition: number; hero: number };
    androidSpring: { dampingRatio: string; stiffness: string };
    gpuOnlyProperties: string[];
  };
  antiPatterns: string[];
  webArchitecture: string[];
  androidArchitecture: string[];
}

export const DESIGN_MODES: Record<DesignModeId, DesignModeSpec> = {
  "anti-ai-slop": {
    id: "anti-ai-slop",
    name: "Mode 1 — Anti-AI-Slop Ultra-Premium",
    tagline:
      "Editorial restraint, crisp white or soft architectural gradient canvases, razor-sharp typography, and zero generic AI clichés.",
    references: [
      "Linear (light editorial sections)",
      "Stripe Press",
      "Apple Newsroom / Teenage Engineering",
      "Raycast Light",
    ],
    philosophy:
      "Luxury is subtraction. Use pure white (#FFFFFF) or whisper-quiet alabaster/stone gradients, 1px hairline borders, strict typographic hierarchy, and purposeful whitespace. Every element earns its pixel.",
    idealFor: [
      "SaaS landing pages & developer tools",
      "Editorial & portfolio websites",
      "Fintech & productivity Android apps (Material 3 Light/Dynamic)",
      "Executive dashboards & B2B products",
    ],
    surfaces: {
      background: "#FFFFFF",
      backgroundGradient:
        "radial-gradient(ellipse 80% 50% at 50% -10%, #F4F4F5 0%, #FFFFFF 70%)",
      surface: "#FAFAFA",
      surfaceElevated: "#FFFFFF",
      border: "rgba(9, 9, 11, 0.08)",
      textPrimary: "#09090B",
      textSecondary: "#52525B",
      defaultAccent: "#18181B",
    },
    typography: {
      webDisplay: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
      webBody: "'Inter', system-ui, -apple-system, sans-serif",
      webMono: "'JetBrains Mono', ui-monospace, monospace",
      androidDisplay: "FontFamily.SansSerif (Variable Weight 600-700)",
      androidBody: "FontFamily.SansSerif (Regular 400, Medium 500)",
      scaleRatio: "1.250 (Major Third) with tight display line-height 1.05",
      trackingDisplay: "-0.035em",
    },
    motion: {
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      durationMs: { micro: 140, transition: 280, hero: 520 },
      androidSpring: {
        dampingRatio: "Spring.DampingRatioNoBouncy",
        stiffness: "Spring.StiffnessMediumLow",
      },
      gpuOnlyProperties: ["transform", "opacity"],
    },
    antiPatterns: [
      "NO generic purple-to-cyan neon gradients on dark backgrounds",
      "NO repetitive 3-column 'feature card with glowing icon box' grids",
      "NO gratuitous backdrop-filter: blur() on every container",
      "NO AI buzzword copy ('Revolutionize', 'Unleash', 'Next-gen AI-powered')",
      "NO heavy, muddy drop shadows (use 1px hairline borders + subtle 1-2% tint shadows)",
      "NO 100vh hero traps that clip on mobile; use min-height: 100svh",
    ],
    webArchitecture: [
      "CSS custom properties for semantic surface/ink tokens",
      "Asymmetric 12-column editorial grid with max-width 1200px",
      "Fluid clamp() typography and hairline dividers",
      "prefers-reduced-motion media query support",
    ],
    androidArchitecture: [
      "Jetpack Compose Material 3 with tonal elevation = 0.dp + 1.dp hairline BorderStroke",
      "Edge-to-edge WindowCompat.setDecorFitsSystemWindows(window, false)",
      "Custom Typography scale with tight letterSpacing (-0.5.sp on display)",
      "HapticFeedbackType.TextHandleMove on primary tactile actions",
    ],
  },

  "cinematic-scroll": {
    id: "cinematic-scroll",
    name: "Mode 2 — Cinematic Scroll Storytelling",
    tagline:
      "Scroll-driven video & image-sequence playback, sticky viewport stages, and choreographed kinetic typography.",
    references: ["https://sloshseltzer.com/", "https://shaastra.org/"],
    philosophy:
      "Turn vertical scroll into a physical timeline scrubber. As the user scrolls, pinned viewports scrub through high-FPS image sequences or video frames with damped interpolation (lerp), while typography and product layers glide in and out of focus.",
    idealFor: [
      "Beverage, consumer brand, & flagship product launches (Slosh Seltzer style)",
      "Tech fest, conference & event experiences (Shaastra style)",
      "Interactive case studies & annual reports",
      "Android onboarding & product-tour storytelling screens",
    ],
    surfaces: {
      background: "#0B0B0F",
      backgroundGradient:
        "radial-gradient(circle at 50% 30%, #181824 0%, #0B0B0F 75%)",
      surface: "#121218",
      surfaceElevated: "#1B1B24",
      border: "rgba(255, 255, 255, 0.10)",
      textPrimary: "#FAFAFA",
      textSecondary: "#A1A1AA",
      defaultAccent: "#FF5A36",
    },
    typography: {
      webDisplay: "'Syne', 'Space Grotesk', system-ui, sans-serif",
      webBody: "'Inter', system-ui, sans-serif",
      webMono: "'JetBrains Mono', monospace",
      androidDisplay: "DisplayLarge / HeadlineLarge with dynamic scale on scroll",
      androidBody: "BodyLarge with high-contrast legibility over media",
      scaleRatio: "1.414 (Augmented Fourth) for dramatic headline contrast",
      trackingDisplay: "-0.04em",
    },
    motion: {
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      durationMs: { micro: 180, transition: 450, hero: 900 },
      androidSpring: {
        dampingRatio: "0.85f",
        stiffness: "Spring.StiffnessLow",
      },
      gpuOnlyProperties: ["transform", "opacity", "clip-path"],
    },
    antiPatterns: [
      "NEVER call video.currentTime = scrollProgress directly on every scroll event without frame-sequence canvas or keyframe buffering (causes severe jank)",
      "NEVER attach heavy layout reads (getBoundingClientRect) inside scroll listeners; pre-compute offsets on resize",
      "NEVER hijack native scrollbars abruptly without smooth lerp damping and touch-device fallback",
      "NEVER hide critical navigation or CTA behind 5+ screens of unskippable scroll",
    ],
    webArchitecture: [
      "Sticky 100dvh <canvas> stage inside a tall scroll-track container (e.g. 400vh)",
      "Preloaded WebP/AVIF frame sequence (or dual-buffered offscreen video/image frames) with smooth lerp (currentFrame += (targetFrame - currentFrame) * 0.1)",
      "Chapter progress normalized [0..1] driving kinetic text opacity, translateY, and clip-path reveals",
      "IntersectionObserver + ResizeObserver + requestAnimationFrame loop that pauses when off-screen",
    ],
    androidArchitecture: [
      "Jetpack Compose LazyColumn / ScrollState driving normalized scrollProgress (0f..1f)",
      "LottieAnimation(progress = { scrollProgress }) or Canvas bitmap frame-scrubber",
      "graphicsLayer { translationY = ...; alpha = ...; scaleX = ... } for zero-recomposition 60/120fps motion",
      "NestedScrollConnection for collapsible hero-to-toolbar morphing",
    ],
  },

  "spatial-bento": {
    id: "spatial-bento",
    name: "Mode 3 — Spatial Bento & Adaptive Native",
    tagline:
      "Modular asymmetric bento grids, tactile surface depth, and adaptive responsive layouts for Web & Android.",
    references: [
      "Apple Bento Product Overviews",
      "Nothing OS / Material 3 Expressive",
      "Chronicle / Framer Bento",
    ],
    philosophy:
      "Organize complex capabilities into scannable, tactile modules of varying visual weight. Each tile acts as a self-contained micro-experience with crisp hierarchy, subtle hover/press physics, and adaptive layout across phone, tablet, and desktop.",
    idealFor: [
      "Feature showcases & product hubs",
      "Android tablet/foldable & phone adaptive apps",
      "Creator dashboards & media libraries",
      "Hardware/IoT companion apps",
    ],
    surfaces: {
      background: "#F7F7F8",
      backgroundGradient:
        "linear-gradient(180deg, #FAFAFA 0%, #F0F1F4 100%)",
      surface: "#FFFFFF",
      surfaceElevated: "#FFFFFF",
      border: "rgba(15, 23, 42, 0.07)",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      defaultAccent: "#2563EB",
    },
    typography: {
      webDisplay: "'Plus Jakarta Sans', system-ui, sans-serif",
      webBody: "'Inter', system-ui, sans-serif",
      webMono: "'JetBrains Mono', monospace",
      androidDisplay: "MaterialTheme.typography.headlineMedium",
      androidBody: "MaterialTheme.typography.bodyMedium",
      scaleRatio: "1.250 (Major Third)",
      trackingDisplay: "-0.025em",
    },
    motion: {
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      durationMs: { micro: 150, transition: 300, hero: 500 },
      androidSpring: {
        dampingRatio: "Spring.DampingRatioLowBouncy",
        stiffness: "Spring.StiffnessMedium",
      },
      gpuOnlyProperties: ["transform", "opacity"],
    },
    antiPatterns: [
      "NO uniform equal-sized 3x3 card grids (defeats asymmetric bento hierarchy)",
      "NO cramming 5+ data points inside a single small bento tile",
      "NO fixed pixel widths that break on foldable/tablet Android screens",
    ],
    webArchitecture: [
      "CSS Grid with grid-auto-flow: dense and semantic span classes (col-span-2, row-span-2)",
      "Container queries (@container) so each tile adapts internally",
      "Tactile press scale (active:scale-[0.985]) and pointer-tracked subtle radial sheen",
    ],
    androidArchitecture: [
      "Material 3 Adaptive NavigationSuiteScaffold & WindowSizeClass breakpoints",
      "Custom BentoGrid composable with dynamic span weights",
      "SharedTransitionLayout + animateDpAsState spring elevation on press",
    ],
  },

  "interactive-3d": {
    id: "interactive-3d",
    name: "Mode 4 — Interactive 3D Touch-Reveal",
    tagline:
      "Real-time 3D WebGL / AGSL shader canvas where every touch, click, or drag on the background reveals and ripples the scene.",
    references: ["https://www.igloo.inc/"],
    philosophy:
      "The background is not static wallpaper—it is a living, tactile 3D surface. Every pointer move, click, or finger touch injects energy into a custom shader or 3D scene, revealing hidden layers, refractive geometry, or particle fields with fluid physics.",
    idealFor: [
      "Creative studios, Web3/AI labs, & flagship brand experiences (Igloo.inc style)",
      "Interactive 3D product configurators & spatial portfolios",
      "Immersive Android lockscreen/launcher-style interactive backgrounds",
      "Gaming, music, & experiential microsites",
    ],
    surfaces: {
      background: "#05070B",
      backgroundGradient:
        "radial-gradient(circle at 50% 50%, #0E1525 0%, #05070B 80%)",
      surface: "rgba(14, 21, 37, 0.72)",
      surfaceElevated: "rgba(22, 32, 56, 0.85)",
      border: "rgba(148, 163, 184, 0.16)",
      textPrimary: "#F8FAFC",
      textSecondary: "#94A3B8",
      defaultAccent: "#38BDF8",
    },
    typography: {
      webDisplay: "'Space Grotesk', 'Syne', system-ui, sans-serif",
      webBody: "'Inter', system-ui, sans-serif",
      webMono: "'JetBrains Mono', monospace",
      androidDisplay: "DisplayMedium (uppercase geometric tracking)",
      androidBody: "BodyMedium with subtle text shadow for 3D legibility",
      scaleRatio: "1.333 (Perfect Fourth)",
      trackingDisplay: "-0.03em",
    },
    motion: {
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      durationMs: { micro: 120, transition: 360, hero: 800 },
      androidSpring: {
        dampingRatio: "0.75f",
        stiffness: "Spring.StiffnessMediumLow",
      },
      gpuOnlyProperties: ["transform", "opacity", "WebGL/AGSL Uniforms"],
    },
    antiPatterns: [
      "NEVER block pointer events on the 3D canvas with an opaque full-screen overlay div (use pointer-events: none on HUD containers, pointer-events: auto on buttons)",
      "NEVER allocate new Three.js Vector3/Matrix4/Texture objects inside useFrame/requestAnimationFrame",
      "NEVER ignore devicePixelRatio clamping (always cap at Math.min(window.devicePixelRatio, 2) for 60fps)",
      "NEVER ship without a graceful 2D/reduced-motion fallback for low-power devices",
    ],
    webArchitecture: [
      "Full-bleed WebGL / Three.js <canvas> with custom GLSL vertex + fragment shader",
      "Touch/pointer ripple ring buffer (uRipples[8] vec4(x, y, startTime, intensity)) for multi-touch reveal waves",
      "Raycaster + smooth damped camera parallax (targetX/Y lerped each frame)",
      "HUD layer with pointer-events: none wrapper and pointer-events: auto interactive controls",
    ],
    androidArchitecture: [
      "Android 13+ AGSL RuntimeShader (RenderEffect.createRuntimeShaderEffect) for real-time touch-reveal ripple & refraction",
      "OpenGL ES 3.0 GLSurfaceView / Google Filament for full 3D mesh scenes",
      "Compose pointerInput(Unit) { awaitPointerEventScope } feeding normalized touch coordinates & timestamps to shader uniforms",
      "SensorManager TYPE_ROTATION_VECTOR (optional) for subtle tilt parallax",
    ],
  },
};

export function buildDesignSystemSpec(params: {
  mode: DesignModeId;
  platform: PlatformTarget;
  brandName?: string;
  accentColor?: string;
  brandTone?: string;
}) {
  const spec = DESIGN_MODES[params.mode];
  const accent = params.accentColor || spec.surfaces.defaultAccent;
  return {
    brand: params.brandName || "Untitled Project",
    tone: params.brandTone || "Modern, intentional, high-craft",
    platform: params.platform,
    mode: spec.id,
    modeName: spec.name,
    tagline: spec.tagline,
    references: spec.references,
    philosophy: spec.philosophy,
    tokens: {
      colors: {
        ...spec.surfaces,
        accent,
      },
      typography: spec.typography,
      spacing: {
        baseUnitPx: 4,
        scale: [4, 8, 12, 16, 24, 32, 48, 64, 96, 128],
        containerMaxWidthPx: 1200,
        androidScreenPaddingDp: 20,
      },
      radii:
        params.mode === "anti-ai-slop"
          ? { sm: "6px", md: "10px", lg: "14px", pill: "9999px" }
          : { sm: "10px", md: "16px", lg: "24px", pill: "9999px" },
      motion: spec.motion,
    },
    architecture: {
      ...(params.platform === "web" || params.platform === "both"
        ? { web: spec.webArchitecture }
        : {}),
      ...(params.platform === "android" || params.platform === "both"
        ? { android: spec.androidArchitecture }
        : {}),
    },
    antiPatternsToEnforce: spec.antiPatterns,
  };
}
