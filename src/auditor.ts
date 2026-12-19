import { DesignModeId } from "./modes.js";

export interface AuditIssue {
  severity: "critical" | "warning" | "suggestion";
  rule: string;
  detail: string;
  fix: string;
}

export interface AuditResult {
  mode: DesignModeId;
  score: number;
  grade: "A+" | "A" | "B" | "C" | "D";
  issues: AuditIssue[];
  passedChecks: string[];
}

export function auditUiCode(params: {
  code: string;
  mode: DesignModeId;
  platform: "web" | "android";
}): AuditResult {
  const { code, mode, platform } = params;
  const issues: AuditIssue[] = [];
  const passedChecks: string[] = [];

  // Universal Anti-AI-Slop checks
  if (/unleash|revolutionize|next-gen ai|supercharge your/i.test(code)) {
    issues.push({
      severity: "warning",
      rule: "anti-ai-slop-copy",
      detail: "Detected generic AI buzzword copy ('Unleash', 'Revolutionize', 'Next-gen AI', etc.).",
      fix: "Replace hype adjectives with concrete product outcomes and crisp editorial copy.",
    });
  } else {
    passedChecks.push("Copy avoids generic AI hype clichés.");
  }

  if (platform === "web") {
    if (/100vh/.test(code) && !/100dvh|100svh/.test(code)) {
      issues.push({
        severity: "warning",
        rule: "viewport-unit-safety",
        detail: "Uses `100vh` without `100svh` or `100dvh`, which clips under mobile browser bars.",
        fix: "Use `100dvh` for pinned stages or `min-height: 100svh` for heroes.",
      });
    } else {
      passedChecks.push("Safe viewport units (no raw 100vh trap).");
    }

    if (!/prefers-reduced-motion/.test(code) && /(transition|animation|requestAnimationFrame|gsap)/i.test(code)) {
      issues.push({
        severity: "warning",
        rule: "reduced-motion-a11y",
        detail: "Animations detected without a `prefers-reduced-motion` guard.",
        fix: "Add `@media (prefers-reduced-motion: reduce)` or check `window.matchMedia('(prefers-reduced-motion: reduce)')`.",
      });
    } else {
      passedChecks.push("Motion accessibility respected or static layout.");
    }

    if (mode === "anti-ai-slop") {
      if (/(#7c3aed|#8b5cf6|#a855f7|linear-gradient\([^)]*(purple|violet|cyan|magenta))/i.test(code)) {
        issues.push({
          severity: "critical",
          rule: "anti-ai-slop-palette",
          detail: "Detected generic purple/violet/cyan AI-slop gradient in Anti-AI-Slop mode.",
          fix: "Switch to a pure white (#FFFFFF) or warm alabaster radial gradient with high-contrast ink (#09090B).",
        });
      } else {
        passedChecks.push("Color palette adheres to Anti-AI-Slop restraint.");
      }

      const blurCount = (code.match(/backdrop-filter\s*:\s*blur/gi) || []).length;
      if (blurCount > 2) {
        issues.push({
          severity: "warning",
          rule: "anti-ai-slop-glass-overuse",
          detail: `Found ${blurCount} instances of backdrop-filter: blur. Overusing frosted glass looks generic.`,
          fix: "Use crisp solid surfaces (#FAFAFA / #FFFFFF) with 1px hairline borders.",
        });
      }
    }

    if (mode === "cinematic-scroll") {
      if (/video\.currentTime\s*=/.test(code)) {
        issues.push({
          severity: "critical",
          rule: "scroll-video-seek-jank",
          detail: "Direct `video.currentTime = ...` assignment on scroll causes severe frame-decode stutter.",
          fix: "Use a preloaded WebP/AVIF frame sequence drawn onto a sticky <canvas> with lerp damping.",
        });
      }
      if (!/requestAnimationFrame/.test(code) && !/ScrollTrigger/.test(code)) {
        issues.push({
          severity: "suggestion",
          rule: "scroll-raf-loop",
          detail: "No `requestAnimationFrame` or `ScrollTrigger` detected for damped scroll interpolation.",
          fix: "Drive frame & chapter progress inside a `requestAnimationFrame` lerp loop.",
        });
      }
    }

    if (mode === "interactive-3d") {
      if (!/devicePixelRatio/.test(code) && /getContext\(['"]webgl/i.test(code)) {
        issues.push({
          severity: "warning",
          rule: "webgl-dpr-clamping",
          detail: "WebGL canvas detected without `Math.min(window.devicePixelRatio, 2)` clamping.",
          fix: "Clamp DPR to max 2 to preserve 60fps on 3x/4x HiDPI displays.",
        });
      }
      if (!/pointer-events\s*:\s*none/.test(code)) {
        issues.push({
          severity: "suggestion",
          rule: "3d-hud-pointer-passthrough",
          detail: "Ensure HUD overlays use `pointer-events: none` (with `auto` on buttons) so background touches reach the 3D canvas.",
          fix: "Add `pointer-events: none` on the HUD wrapper.",
        });
      }
    }
  } else {
    // Android Compose checks
    if (/Thread\.sleep/.test(code)) {
      issues.push({
        severity: "critical",
        rule: "android-main-thread-block",
        detail: "Blocking `Thread.sleep` detected in UI code.",
        fix: "Use `LaunchedEffect` + `delay()` or `withFrameNanos`.",
      });
    }
    if (mode === "interactive-3d" && !/RuntimeShader|GLSurfaceView|Filament/i.test(code)) {
      issues.push({
        severity: "warning",
        rule: "android-3d-engine",
        detail: "No AGSL `RuntimeShader`, `GLSurfaceView`, or `Filament` detected for Interactive 3D mode.",
        fix: "Use AGSL `RuntimeShader` (API 33+) with `pointerInput` for touch-reveal background shaders.",
      });
    }
    if (!/graphicsLayer/.test(code) && /(animateFloatAsState|ScrollState|LazyListState)/.test(code)) {
      issues.push({
        severity: "suggestion",
        rule: "compose-graphics-layer",
        detail: "Scroll or animated state detected without `Modifier.graphicsLayer {}`.",
        fix: "Apply transforms/alpha inside `graphicsLayer {}` to skip recomposition and layout phases.",
      });
    } else {
      passedChecks.push("Compose animation / rendering checks passed.");
    }
  }

  const penalty = issues.reduce((acc, i) => {
    if (i.severity === "critical") return acc + 25;
    if (i.severity === "warning") return acc + 12;
    return acc + 5;
  }, 0);

  const score = Math.max(0, 100 - penalty);
  const grade =
    score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D";

  return { mode, score, grade, issues, passedChecks };
}
