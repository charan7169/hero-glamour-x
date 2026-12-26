import fs from "node:fs";
import * as parse5 from "parse5";
import postcss from "postcss";
import * as acorn from "acorn";
import { DesignModeId } from "../modes.js";
import { ProjectContextProfile } from "../knowledge/store.js";

export type EvaluationLayer =
  | "html-ast"
  | "css-ast"
  | "js-ast"
  | "component-architecture"
  | "content-authenticity"
  | "brand-direction"
  | "motion-choreography"
  | "regex-heuristic"
  | "browser-functional"
  | "responsive-screenshot"
  | "accessibility-runtime"
  | "performance-runtime"
  | "webgl-lifecycle";

export interface LayeredFinding {
  id: string;
  layer: EvaluationLayer;
  dimension:
    | "designQuality"
    | "usability"
    | "accessibility"
    | "performance"
    | "maintainability"
    | "originality"
    | "clientCompliance";
  severity: "critical" | "warning" | "suggestion";
  confidence: "high" | "medium" | "low";
  rule: string;
  evidence: string;
  fix: string;
}

export interface BrowserTelemetryInput {
  runtimeVerified?: boolean;
  testedViewports?: string[];
  consoleErrors?: string[];
  axeViolations?: Array<{ id: string; impact?: string; description?: string }>;
  lcpMs?: number;
  cls?: number;
  fps?: number;
  webglContextLostHandled?: boolean;
  screenshotPaths?: string[];
  functionalChecksPassed?: string[];
  functionalChecksFailed?: string[];
}

export interface DimensionScores {
  designQuality: number;
  usability: number;
  accessibility: number;
  performance: number;
  maintainability: number;
  originality: number;
  clientCompliance: number;
}

export interface LayeredEvaluationResult {
  mode: DesignModeId;
  platform: "web" | "android";
  compositeScore: number;
  confidence: number;
  grade: "A+" | "A" | "B" | "C" | "D";
  scores: DimensionScores;
  findings: LayeredFinding[];
  passedEvidence: Array<{ layer: EvaluationLayer; detail: string }>;
  coverage: {
    layersExecuted: EvaluationLayer[];
    untestedAreas: string[];
    staticCoverageRatio: number;
    runtimeVerified: boolean;
  };
  capReason: string | null;
}

function walkHtml(node: any, visitor: (el: any) => void) {
  if (!node) return;
  if (node.tagName) visitor(node);
  if (Array.isArray(node.childNodes)) {
    for (const child of node.childNodes) walkHtml(child, visitor);
  }
}

function getAttr(el: any, name: string): string | undefined {
  const attr = (el.attrs || []).find((a: any) => a.name.toLowerCase() === name.toLowerCase());
  return attr ? String(attr.value) : undefined;
}

function getTextContent(node: any): string {
  if (!node) return "";
  if (node.nodeName === "#text") return String(node.value || "");
  if (!Array.isArray(node.childNodes)) return "";
  return node.childNodes.map(getTextContent).join("");
}

function walkJsAst(node: any, visitor: (n: any) => void) {
  if (!node || typeof node !== "object") return;
  if (typeof node.type === "string") visitor(node);
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "range") continue;
    const val = node[key];
    if (Array.isArray(val)) {
      for (const item of val) walkJsAst(item, visitor);
    } else if (val && typeof val.type === "string") {
      walkJsAst(val, visitor);
    }
  }
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function evaluateUiLayered(params: {
  code: string;
  mode: DesignModeId;
  platform: "web" | "android";
  projectProfile?: ProjectContextProfile | null;
  browserTelemetry?: BrowserTelemetryInput;
}): LayeredEvaluationResult {
  const { code, mode, platform, projectProfile, browserTelemetry } = params;
  const findings: LayeredFinding[] = [];
  const passedEvidence: Array<{ layer: EvaluationLayer; detail: string }> = [];
  const layersExecuted = new Set<EvaluationLayer>();
  const untestedAreas: string[] = [];

  const addFinding = (f: Omit<LayeredFinding, "id">) => {
    findings.push({ id: `f-${findings.length + 1}`, ...f });
  };

  if (platform === "web") {
    // 1. HTML5 AST Analysis (parse5)
    layersExecuted.add("html-ast");
    const doc = parse5.parse(code);
    let hasDoctype = false;
    let hasViewport = false;
    let hasTitle = false;
    let hasMain = false;
    let hasHeader = false;
    let h1Count = 0;
    let imgCount = 0;
    let missingAltCount = 0;
    let clickableDivCount = 0;
    let videoCount = 0;
    let canvasCount = 0;
    let inlineStyleCount = 0;
    const styleBlocks: string[] = [];
    const scriptBlocks: string[] = [];

    for (const child of (doc as any).childNodes || []) {
      if (child.nodeName === "#documentType") hasDoctype = true;
    }

    walkHtml(doc, (el) => {
      const tag = String(el.tagName).toLowerCase();
      if (getAttr(el, "style")) inlineStyleCount += 1;

      if (tag === "meta" && getAttr(el, "name") === "viewport") hasViewport = true;
      if (tag === "title" && getTextContent(el).trim().length > 0) hasTitle = true;
      if (tag === "main") hasMain = true;
      if (tag === "header") hasHeader = true;
      if (tag === "h1") h1Count += 1;
      if (tag === "img") {
        imgCount += 1;
        if (getAttr(el, "alt") === undefined) missingAltCount += 1;
      }
      if ((tag === "div" || tag === "span") && getAttr(el, "onclick") && !getAttr(el, "role")) {
        clickableDivCount += 1;
      }
      if (tag === "video") videoCount += 1;
      if (tag === "canvas") canvasCount += 1;
      if (tag === "style") styleBlocks.push(getTextContent(el));
      if (tag === "script" && !getAttr(el, "src")) scriptBlocks.push(getTextContent(el));
    });

    const looksLikeFullPage = /<!doctype|<html|<head|<body/i.test(code);
    if (looksLikeFullPage && !hasDoctype) {
      addFinding({
        layer: "html-ast",
        dimension: "maintainability",
        severity: "warning",
        confidence: "high",
        rule: "missing-doctype",
        evidence: "HTML document lacks <!DOCTYPE html>.",
        fix: "Add <!DOCTYPE html> at line 1 to guarantee standards mode.",
      });
    }
    if (looksLikeFullPage && !hasViewport) {
      addFinding({
        layer: "html-ast",
        dimension: "usability",
        severity: "critical",
        confidence: "high",
        rule: "missing-viewport-meta",
        evidence: "Missing <meta name=\"viewport\"> tag; mobile browsers will zoom out.",
        fix: "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />.",
      });
    }
    if (looksLikeFullPage && !hasTitle) {
      addFinding({
        layer: "html-ast",
        dimension: "accessibility",
        severity: "warning",
        confidence: "high",
        rule: "missing-document-title",
        evidence: "Missing non-empty <title> element.",
        fix: "Provide a descriptive <title> for screen readers and browser tabs.",
      });
    }
    if (!hasMain) {
      addFinding({
        layer: "html-ast",
        dimension: "accessibility",
        severity: "warning",
        confidence: "high",
        rule: "missing-main-landmark",
        evidence: "parse5 AST found no <main> landmark.",
        fix: "Wrap primary page content in a <main> landmark.",
      });
    } else {
      passedEvidence.push({ layer: "html-ast", detail: "Semantic <main> landmark present in DOM AST." });
    }
    if (h1Count === 0) {
      addFinding({
        layer: "html-ast",
        dimension: "accessibility",
        severity: "warning",
        confidence: "high",
        rule: "missing-h1",
        evidence: "No <h1> heading found in DOM AST.",
        fix: "Include one primary <h1> heading for clear hierarchy.",
      });
    } else if (h1Count > 1) {
      addFinding({
        layer: "html-ast",
        dimension: "accessibility",
        severity: "suggestion",
        confidence: "medium",
        rule: "multiple-h1",
        evidence: `Found ${h1Count} <h1> elements.`,
        fix: "Prefer a single primary <h1> and use <h2>–<h3> for sections.",
      });
    }
    if (missingAltCount > 0) {
      addFinding({
        layer: "html-ast",
        dimension: "accessibility",
        severity: "critical",
        confidence: "high",
        rule: "img-missing-alt",
        evidence: `${missingAltCount} of ${imgCount} <img> tags lack an alt attribute.`,
        fix: "Add descriptive alt text (or alt=\"\" for purely decorative images).",
      });
    }
    if (clickableDivCount > 0) {
      addFinding({
        layer: "html-ast",
        dimension: "accessibility",
        severity: "critical",
        confidence: "high",
        rule: "non-semantic-clickable",
        evidence: `Found ${clickableDivCount} clickable <div>/<span> without role or keyboard semantics.`,
        fix: "Use native <button type=\"button\"> or <a> elements.",
      });
    }

    // 2. CSS AST Analysis (postcss)
    const cssSource = styleBlocks.length > 0 ? styleBlocks.join("\n") : /[{};:]/.test(code) && !looksLikeFullPage ? code : "";
    if (cssSource.trim().length > 0) {
      layersExecuted.add("css-ast");
      try {
        const root = postcss.parse(cssSource);
        let uses100vhOnly = false;
        let usesSafeViewport = false;
        let hasReducedMotion = false;
        let hasFixedHeader = false;
        let hasScrollMarginTop = false;
        let hasLayoutAnim = false;
        let hasGpuAnim = false;
        let hasInfiniteAnim = false;
        let outlineRemoved = false;
        let fixedWidthOverflowPx = 0;
        let maxBackdropBlurPx = 0;
        let maxZIndex = 0;

        root.walkAtRules("media", (atRule) => {
          if (/prefers-reduced-motion/i.test(atRule.params)) hasReducedMotion = true;
        });

        root.walkDecls((decl) => {
          const prop = decl.prop.toLowerCase();
          const val = decl.value.toLowerCase();
          if (/100vh/.test(val)) uses100vhOnly = true;
          if (/100dvh|100svh/.test(val)) usesSafeViewport = true;
          if (prop === "position" && (val === "fixed" || val === "sticky")) hasFixedHeader = true;
          if (prop === "scroll-margin-top") hasScrollMarginTop = true;
          if (prop === "z-index" && /^\d+$/.test(val)) maxZIndex = Math.max(maxZIndex, Number(val));
          if (prop === "width") {
            const m = val.match(/^(\d+(?:\.\d+)?)px$/);
            if (m && Number(m[1]) >= 600) fixedWidthOverflowPx = Math.max(fixedWidthOverflowPx, Number(m[1]));
          }
          if (prop === "outline" && (val === "none" || val === "0" || val === "0px")) {
            outlineRemoved = true;
          }
          if ((prop === "backdrop-filter" || prop === "-webkit-backdrop-filter") && /blur\(/.test(val)) {
            const bm = val.match(/blur\((\d+(?:\.\d+)?)px\)/);
            if (bm) maxBackdropBlurPx = Math.max(maxBackdropBlurPx, Number(bm[1]));
          }
          if (prop === "animation" || prop === "animation-iteration-count") {
            if (/\binfinite\b/.test(val)) hasInfiniteAnim = true;
          }
          if (prop === "transition" || prop === "animation") {
            if (/\b(top|left|right|bottom|width|height|margin|padding)\b/.test(val)) hasLayoutAnim = true;
            if (/\b(transform|opacity|filter)\b/.test(val)) hasGpuAnim = true;
          }
        });

        if (fixedWidthOverflowPx >= 600) {
          addFinding({
            layer: "css-ast",
            dimension: "usability",
            severity: "warning",
            confidence: "high",
            rule: "fixed-width-mobile-overflow",
            evidence: `CSS AST found fixed width: ${fixedWidthOverflowPx}px which risks horizontal overflow on mobile viewports.`,
            fix: "Replace fixed pixel widths with max-width + width: 100% or fluid clamp()/grid layouts.",
          });
        }
        if (outlineRemoved) {
          addFinding({
            layer: "css-ast",
            dimension: "accessibility",
            severity: "warning",
            confidence: "high",
            rule: "focus-outline-removed",
            evidence: "CSS AST found outline: none/0 which can hide keyboard focus indicators.",
            fix: "Provide a high-contrast :focus-visible outline or ring instead of suppressing focus visibility.",
          });
        }
        if (maxBackdropBlurPx >= 24) {
          addFinding({
            layer: "css-ast",
            dimension: "performance",
            severity: "warning",
            confidence: "medium",
            rule: "excessive-backdrop-blur",
            evidence: `CSS AST found backdrop-filter: blur(${maxBackdropBlurPx}px), which can degrade mobile GPU compositing and readability.`,
            fix: "Reduce blur radius (8px–16px) or use a crisp translucent surface fallback.",
          });
        }
        if (hasInfiniteAnim && !hasReducedMotion) {
          addFinding({
            layer: "css-ast",
            dimension: "accessibility",
            severity: "warning",
            confidence: "high",
            rule: "infinite-animation-no-reduced-motion",
            evidence: "CSS AST found infinite animation without @media (prefers-reduced-motion: reduce).",
            fix: "Pause or disable infinite animations inside @media (prefers-reduced-motion: reduce).",
          });
        }

        const parseHex = (raw: string): [number, number, number] | null => {
          const m = raw.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
          if (!m) return null;
          let hex = m[1];
          if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
          return [
            parseInt(hex.slice(0, 2), 16),
            parseInt(hex.slice(2, 4), 16),
            parseInt(hex.slice(4, 6), 16),
          ];
        };
        const relLum = ([r, g, b]: [number, number, number]) => {
          const lin = [r, g, b].map((c) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
        };
        const contrastRatio = (a: [number, number, number], b: [number, number, number]) => {
          const la = relLum(a);
          const lb = relLum(b);
          return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
        };
        let lowContrastCount = 0;
        let lowContrastSample = "";
        root.walkRules((rule) => {
          let fg: [number, number, number] | null = null;
          let bg: [number, number, number] | null = null;
          let fgRaw = "";
          let bgRaw = "";
          rule.walkDecls((d) => {
            const p = d.prop.toLowerCase();
            if (p === "color") {
              const parsed = parseHex(d.value);
              if (parsed) { fg = parsed; fgRaw = d.value.trim(); }
            }
            if (p === "background-color" || p === "background") {
              const firstHex = d.value.match(/#[0-9a-f]{3,6}/i)?.[0];
              if (firstHex) {
                const parsed = parseHex(firstHex);
                if (parsed) { bg = parsed; bgRaw = firstHex; }
              }
            }
          });
          if (fg && bg) {
            const ratio = contrastRatio(fg, bg);
            if (ratio < 4.5) {
              lowContrastCount += 1;
              if (!lowContrastSample) {
                lowContrastSample = `${rule.selector} (${fgRaw} on ${bgRaw}, ratio ${ratio.toFixed(2)}:1)`;
              }
            }
          }
        });
        if (lowContrastCount > 0) {
          addFinding({
            layer: "css-ast",
            dimension: "accessibility",
            severity: "critical",
            confidence: "high",
            rule: "low-color-contrast",
            evidence: `CSS AST found ${lowContrastCount} rule(s) below WCAG 2.2 AA 4.5:1 contrast, e.g. ${lowContrastSample}.`,
            fix: "Increase foreground/background luminance contrast to at least 4.5:1 for normal text (3.0:1 for large text).",
          });
        }

        if (uses100vhOnly && !usesSafeViewport) {
          addFinding({
            layer: "css-ast",
            dimension: "usability",
            severity: "warning",
            confidence: "high",
            rule: "viewport-100vh-clip",
            evidence: "CSS AST found 100vh without 100dvh or 100svh fallback.",
            fix: "Use 100dvh or min-height: 100svh so mobile browser bars do not clip content.",
          });
        }
        if ((hasGpuAnim || hasLayoutAnim) && !hasReducedMotion) {
          addFinding({
            layer: "css-ast",
            dimension: "accessibility",
            severity: "warning",
            confidence: "high",
            rule: "missing-reduced-motion",
            evidence: "Animated CSS declarations found without @media (prefers-reduced-motion: reduce).",
            fix: "Add @media (prefers-reduced-motion: reduce) to disable non-essential motion.",
          });
        } else if (hasReducedMotion) {
          passedEvidence.push({ layer: "css-ast", detail: "Verified @media (prefers-reduced-motion) rule in CSS AST." });
        }
        if (hasLayoutAnim) {
          addFinding({
            layer: "css-ast",
            dimension: "performance",
            severity: "warning",
            confidence: "high",
            rule: "layout-thrashing-transition",
            evidence: "CSS transitions/animations target layout properties (top/left/width/height).",
            fix: "Animate compositor-only properties (transform, opacity) for 60fps.",
          });
        }
        if (hasFixedHeader && hasHeader && !hasScrollMarginTop) {
          addFinding({
            layer: "css-ast",
            dimension: "usability",
            severity: "suggestion",
            confidence: "medium",
            rule: "anchor-scroll-margin",
            evidence: "Fixed/sticky positioning detected without scroll-margin-top on anchored sections.",
            fix: "Add scroll-margin-top to section targets so anchor jumps do not hide headings behind the header.",
          });
        }
        if (maxZIndex > 0) {
          passedEvidence.push({ layer: "css-ast", detail: `Parsed CSS z-index layering (max z-index: ${maxZIndex}).` });
        }
      } catch (err: any) {
        addFinding({
          layer: "css-ast",
          dimension: "maintainability",
          severity: "warning",
          confidence: "high",
          rule: "css-parse-error",
          evidence: `PostCSS failed to parse CSS cleanly: ${err?.message || "syntax error"}`,
          fix: "Fix CSS syntax errors so styles compile predictably across browsers.",
        });
      }
    } else {
      untestedAreas.push("css-ast (no inline/standalone CSS rules found)");
    }

    // 3. JS AST Analysis (acorn)
    const jsSource = scriptBlocks.join("\n");
    if (jsSource.trim().length > 0) {
      layersExecuted.add("js-ast");
      try {
        const ast = acorn.parse(jsSource, { ecmaVersion: "latest", sourceType: "module" });
        let usesRaf = false;
        let usesDprClamp = false;
        let usesWebgl = false;
        let handlesContextLost = false;
        let hasDirectVideoSeek = false;
        let hasInnerHtmlSink = false;

        walkJsAst(ast, (n) => {
          if (n.type === "Identifier" && n.name === "requestAnimationFrame") usesRaf = true;
          if (n.type === "Identifier" && n.name === "devicePixelRatio") usesDprClamp = true;
          if (n.type === "Literal" && typeof n.value === "string") {
            if (/webgl/i.test(n.value)) usesWebgl = true;
            if (n.value === "webglcontextlost") handlesContextLost = true;
          }
          if (
            n.type === "AssignmentExpression" &&
            n.left?.type === "MemberExpression" &&
            n.left.property?.name === "currentTime"
          ) {
            hasDirectVideoSeek = true;
          }
          if (
            n.type === "AssignmentExpression" &&
            n.left?.type === "MemberExpression" &&
            n.left.property?.name === "innerHTML"
          ) {
            hasInnerHtmlSink = true;
          }
        });

        if (hasDirectVideoSeek && mode === "cinematic-scroll") {
          addFinding({
            layer: "js-ast",
            dimension: "performance",
            severity: "warning",
            confidence: "medium",
            rule: "direct-video-seek",
            evidence: "JS AST found direct .currentTime assignment; ensure seek rate is damped or GOP (-g 24) is tight.",
            fix: "Gate seeks inside requestAnimationFrame or use smooth playback-rate transitions.",
          });
        }
        if ((usesWebgl || canvasCount > 0) && !usesDprClamp) {
          addFinding({
            layer: "webgl-lifecycle",
            dimension: "performance",
            severity: "warning",
            confidence: "high",
            rule: "webgl-dpr-clamp",
            evidence: "Canvas/WebGL detected in AST without devicePixelRatio clamping.",
            fix: "Clamp renderer/canvas DPR to Math.min(window.devicePixelRatio, 2).",
          });
        }
        if (usesWebgl) {
          layersExecuted.add("webgl-lifecycle");
          if (!handlesContextLost) {
            addFinding({
              layer: "webgl-lifecycle",
              dimension: "maintainability",
              severity: "warning",
              confidence: "high",
              rule: "webgl-context-lost",
              evidence: "WebGL context initialized without webglcontextlost listener.",
              fix: "Attach webglcontextlost / webglcontextrestored handlers and dispose GPU resources on teardown.",
            });
          } else {
            passedEvidence.push({ layer: "webgl-lifecycle", detail: "WebGL context loss handler detected in JS AST." });
          }
        }
        if (hasInnerHtmlSink) {
          addFinding({
            layer: "js-ast",
            dimension: "maintainability",
            severity: "suggestion",
            confidence: "medium",
            rule: "innerhtml-sink",
            evidence: "JS AST detected .innerHTML assignment; ensure no untrusted input reaches it.",
            fix: "Use textContent or sanitize dynamic strings before rendering.",
          });
        }
        if (usesRaf) {
          layersExecuted.add("motion-choreography");
          passedEvidence.push({ layer: "motion-choreography", detail: "requestAnimationFrame loop verified in JS AST." });
        }
      } catch (err: any) {
        addFinding({
          layer: "js-ast",
          dimension: "maintainability",
          severity: "critical",
          confidence: "high",
          rule: "js-parse-error",
          evidence: `Acorn JS AST parse error: ${err?.message || "syntax error"}`,
          fix: "Resolve JavaScript syntax errors.",
        });
      }
    } else {
      untestedAreas.push("js-ast (no inline <script> logic present)");
    }

    // 4. Component Architecture & Maintainability
    layersExecuted.add("component-architecture");
    if (inlineStyleCount > 5) {
      addFinding({
        layer: "component-architecture",
        dimension: "maintainability",
        severity: "warning",
        confidence: "high",
        rule: "excessive-inline-styles",
        evidence: `Found ${inlineStyleCount} elements using inline style attributes.`,
        fix: "Move styling into semantic CSS classes and design tokens.",
      });
    } else {
      passedEvidence.push({ layer: "component-architecture", detail: `Low inline-style coupling (${inlineStyleCount} instances).` });
    }

    // 5. Content Authenticity & Brand Direction Alignment (never blindly banning colors/gradients!)
    layersExecuted.add("content-authenticity");
    layersExecuted.add("brand-direction");
    if (/lorem ipsum|placeholder text|coming soon/i.test(code)) {
      addFinding({
        layer: "content-authenticity",
        dimension: "originality",
        severity: "warning",
        confidence: "high",
        rule: "placeholder-copy",
        evidence: "Detected placeholder text ('lorem ipsum' / 'placeholder text').",
        fix: "Replace placeholder copy with authentic product messaging.",
      });
    }
    if (projectProfile) {
      const brandFound = new RegExp(projectProfile.brandName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(code);
      if (!brandFound) {
        addFinding({
          layer: "brand-direction",
          dimension: "clientCompliance",
          severity: "warning",
          confidence: "high",
          rule: "brand-name-missing",
          evidence: `Project profile brand "${projectProfile.brandName}" not found in UI output.`,
          fix: `Ensure "${projectProfile.brandName}" identity appears cleanly in header/hero/metadata.`,
        });
      } else {
        passedEvidence.push({ layer: "brand-direction", detail: `Matches project brand "${projectProfile.brandName}".` });
      }
    } else {
      untestedAreas.push("brand-direction (no ProjectContextProfile bound)");
    }

    // 6. Low-Confidence Regex Heuristic Checks & Generic AI-Slop Pattern Detection
    layersExecuted.add("regex-heuristic");
    if (/\b(unleash|revolutionize|supercharge your|next-gen ai|elevate your workflow|seamless synergy)\b/i.test(code)) {
      addFinding({
        layer: "regex-heuristic",
        dimension: "originality",
        severity: "suggestion",
        confidence: "low",
        rule: "generic-marketing-cliche",
        evidence: "Low-confidence regex matched generic AI marketing cliché phrasing.",
        fix: "Replace generic hype with concrete product facts and measurable outcomes.",
      });
    }
    const blurDecls = (code.match(/backdrop-filter\s*:\s*blur/gi) || []).length;
    if (blurDecls >= 4 && !/glass|frosted|translucent/i.test(projectProfile?.creativeDirection || "")) {
      addFinding({
        layer: "content-authenticity",
        dimension: "originality",
        severity: "warning",
        confidence: "medium",
        rule: "unnecessary-glassmorphism-overuse",
        evidence: `Found ${blurDecls} backdrop-filter: blur declarations without a glassmorphism creative direction.`,
        fix: "Reserve frosted blur for purposeful overlays; use crisp solid or hairline surfaces elsewhere.",
      });
    }
    const gradientCount = (code.match(/linear-gradient\s*\(/gi) || []).length;
    if (gradientCount >= 6) {
      addFinding({
        layer: "content-authenticity",
        dimension: "designQuality",
        severity: "suggestion",
        confidence: "medium",
        rule: "repeated-gradient-spam",
        evidence: `Found ${gradientCount} linear-gradient() declarations; verify each serves hierarchy rather than decorative clutter.`,
        fix: "Consolidate gradients into purposeful focal surfaces or scrims.",
      });
    }
    if (videoCount > 0) {
      passedEvidence.push({ layer: "html-ast", detail: `Found ${videoCount} <video> element(s) in DOM AST.` });
    }
  } else {
    // Android Compose minimal AST-free heuristic notice
    layersExecuted.add("regex-heuristic");
    untestedAreas.push("kotlin-ast-compiler (Android Kotlin AST requires Gradle/detekt runtime)");
    if (/Thread\.sleep/.test(code)) {
      addFinding({
        layer: "regex-heuristic",
        dimension: "performance",
        severity: "critical",
        confidence: "high",
        rule: "android-main-thread-sleep",
        evidence: "Detected Thread.sleep in Compose UI code.",
        fix: "Use LaunchedEffect + delay() or coroutine dispatchers.",
      });
    }
  }

  // 7. Runtime / Browser / A11y / Performance Telemetry Integration
  // Never trust unverified caller-supplied telemetry: require real existing screenshot files on disk or explicit runtimeVerified from Playwright.
  const verifiedScreenshots = (browserTelemetry?.screenshotPaths || []).filter((p) => fs.existsSync(p));
  const hasBrowser = Boolean(
    browserTelemetry &&
      (browserTelemetry.runtimeVerified === true || verifiedScreenshots.length > 0) &&
      (browserTelemetry.testedViewports?.length || verifiedScreenshots.length > 0)
  );
  if (browserTelemetry && hasBrowser) {
    if (browserTelemetry.testedViewports?.length) {
      layersExecuted.add("browser-functional");
      passedEvidence.push({
        layer: "browser-functional",
        detail: `Tested viewports: ${browserTelemetry.testedViewports.join(", ")}.`,
      });
    } else {
      untestedAreas.push("browser-functional");
    }
    if (verifiedScreenshots.length > 0) {
      layersExecuted.add("responsive-screenshot");
      passedEvidence.push({
        layer: "responsive-screenshot",
        detail: `Captured ${verifiedScreenshots.length} verified screenshot(s) on disk.`,
      });
    } else {
      untestedAreas.push("responsive-screenshot");
    }
    if (browserTelemetry.consoleErrors?.length) {
      addFinding({
        layer: "browser-functional",
        dimension: "maintainability",
        severity: "critical",
        confidence: "high",
        rule: "runtime-console-errors",
        evidence: `Browser reported ${browserTelemetry.consoleErrors.length} console error(s): ${browserTelemetry.consoleErrors[0]}`,
        fix: "Resolve all runtime console exceptions.",
      });
    }
    if (browserTelemetry.axeViolations) {
      layersExecuted.add("accessibility-runtime");
      for (const v of browserTelemetry.axeViolations) {
        addFinding({
          layer: "accessibility-runtime",
          dimension: "accessibility",
          severity: v.impact === "critical" || v.impact === "serious" ? "critical" : "warning",
          confidence: "high",
          rule: `axe-${v.id}`,
          evidence: v.description || `Accessibility violation: ${v.id}`,
          fix: `Resolve WCAG rule ${v.id}.`,
        });
      }
    } else {
      untestedAreas.push("accessibility-runtime (axe/DOM runtime check not supplied)");
    }
    if (typeof browserTelemetry.lcpMs === "number" || typeof browserTelemetry.fps === "number") {
      layersExecuted.add("performance-runtime");
      const lcpBudget = projectProfile?.performanceBudgets?.lcpMs ?? 2500;
      if (typeof browserTelemetry.lcpMs === "number" && browserTelemetry.lcpMs > lcpBudget) {
        addFinding({
          layer: "performance-runtime",
          dimension: "performance",
          severity: "warning",
          confidence: "high",
          rule: "lcp-budget-exceeded",
          evidence: `LCP ${browserTelemetry.lcpMs}ms exceeded budget ${lcpBudget}ms.`,
          fix: "Preload hero media and optimize above-the-fold payload.",
        });
      }
    } else {
      untestedAreas.push("performance-runtime (LCP/CLS/FPS not measured)");
    }
  } else {
    untestedAreas.push(
      "browser-functional (live browser execution not run)",
      "responsive-screenshot (visual desktop + mobile check not run)",
      "accessibility-runtime (axe runtime audit not run)",
      "performance-runtime (Web Vitals / FPS not measured)"
    );
  }

  // Score calculation: never start at 100 blindly; deduct per dimension and cap by evidence coverage!
  const dimPenalty: DimensionScores = {
    designQuality: 0,
    usability: 0,
    accessibility: 0,
    performance: 0,
    maintainability: 0,
    originality: 0,
    clientCompliance: 0,
  };

  for (const f of findings) {
    const pts = f.severity === "critical" ? 22 : f.severity === "warning" ? 11 : 4;
    dimPenalty[f.dimension] += pts;
  }

  // If code is tiny/trivial (< 120 chars), cap baseline below 75 so `<div>Hello</div>` NEVER scores 100!
  const trivialPenalty = code.trim().length < 120 ? 28 : 0;
  const runtimeCap = hasBrowser ? 100 : 88;
  const capReason = hasBrowser
    ? null
    : "Capped at 88/100 max because runtime browser, screenshot, accessibility, and Web Vitals layers were not executed (never assign 100/100 on static inspection alone).";

  const scores: DimensionScores = {
    designQuality: clampScore(Math.min(runtimeCap, 94 - trivialPenalty - dimPenalty.designQuality)),
    usability: clampScore(Math.min(runtimeCap, 95 - trivialPenalty - dimPenalty.usability)),
    accessibility: clampScore(Math.min(runtimeCap, 95 - trivialPenalty - dimPenalty.accessibility)),
    performance: clampScore(Math.min(runtimeCap, 94 - trivialPenalty - dimPenalty.performance)),
    maintainability: clampScore(Math.min(runtimeCap, 96 - trivialPenalty - dimPenalty.maintainability)),
    originality: clampScore(Math.min(runtimeCap, 92 - trivialPenalty - dimPenalty.originality)),
    clientCompliance: clampScore(Math.min(projectProfile ? runtimeCap : 85, 94 - trivialPenalty - dimPenalty.clientCompliance)),
  };

  const criticalCount = findings.filter((f) => f.severity === "critical").length;
  const failedChecksCount = browserTelemetry?.functionalChecksFailed?.length ?? 0;

  let compositeScore = clampScore(
    (scores.designQuality +
      scores.usability +
      scores.accessibility +
      scores.performance +
      scores.maintainability +
      scores.originality +
      scores.clientCompliance) /
      7
  );

  let finalCapReason = capReason;
  if (criticalCount >= 2 || failedChecksCount >= 2) {
    compositeScore = Math.min(compositeScore, 58);
    finalCapReason = `Capped at 58/100 because ${criticalCount} critical defect(s) and ${failedChecksCount} failed functional check(s) were detected.`;
  } else if (criticalCount >= 1 || failedChecksCount >= 1) {
    compositeScore = Math.min(compositeScore, 68);
    finalCapReason = `Capped at 68/100 because ${criticalCount} critical defect(s) and ${failedChecksCount} failed functional check(s) were detected.`;
  }

  const staticCoverageRatio = Number((Math.min(1, layersExecuted.size / 7)).toFixed(2));
  const confidence = Number((hasBrowser ? 0.92 : Math.min(0.76, 0.35 + staticCoverageRatio * 0.4)).toFixed(2));
  const grade =
    compositeScore >= 95 ? "A+" : compositeScore >= 85 ? "A" : compositeScore >= 70 ? "B" : compositeScore >= 55 ? "C" : "D";

  return {
    mode,
    platform,
    compositeScore,
    confidence,
    grade,
    scores,
    findings,
    passedEvidence,
    coverage: {
      layersExecuted: Array.from(layersExecuted),
      untestedAreas,
      staticCoverageRatio,
      runtimeVerified: hasBrowser,
    },
    capReason: finalCapReason,
  };
}
