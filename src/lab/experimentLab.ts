import fs from "node:fs";
import path from "node:path";
import { DesignModeId } from "../modes.js";
import { evaluateUiLayered } from "../evaluation/layeredEvaluator.js";
import { KnowledgeStore } from "../knowledge/store.js";
import { PatternLibrary, PatternCategory } from "../patterns/library.js";
import { runPlaywrightInspection, BrowserInspectionEvidence } from "../browser/playwrightLab.js";

const DANGEROUS_PATTERNS: Array<[RegExp, string]> = [
  [/\beval\s*\(/, "eval() blocked in experiment sandbox"],
  [/new\s+Function\s*\(/, "Function() constructor blocked in experiment sandbox"],
  [/child_process|require\(['"]fs['"]\)/, "Node fs/process access blocked in browser experiment"],
  [/<script[^>]+src=["']https?:\/\//i, "Uninspected external script tag blocked in sandbox"],
];

export function runDesignExperiment(params: {
  store: KnowledgeStore;
  patterns: PatternLibrary;
  name: string;
  category: PatternCategory;
  mode: DesignModeId;
  code: string;
  suitableIndustries?: string[];
  workspaceRoot?: string;
}) {
  const slug = params.name.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "experiment";
  const sandboxDir = path.resolve(params.workspaceRoot ?? process.cwd(), "experiments", slug);

  const securityViolations = DANGEROUS_PATTERNS.filter(([rx]) => rx.test(params.code)).map(([, msg]) => msg);
  if (securityViolations.length > 0) {
    params.store.logAudit("experiment_blocked_sandbox", "experiment-lab", null, {
      name: params.name,
      securityViolations,
    });
    return {
      passed: false,
      blockedBySandbox: true,
      runtimeVerified: false,
      securityViolations,
      message: "Experiment rejected by security sandbox before execution.",
    };
  }

  const evaluation = evaluateUiLayered({
    code: params.code,
    mode: params.mode,
    platform: "web",
  });

  const criticals = evaluation.findings.filter((f) => f.severity === "critical");
  const passed = criticals.length === 0 && evaluation.compositeScore >= 65;

  fs.mkdirSync(sandboxDir, { recursive: true });
  fs.writeFileSync(path.join(sandboxDir, "index.html"), params.code, "utf-8");
  fs.writeFileSync(path.join(sandboxDir, "evaluation.json"), JSON.stringify(evaluation, null, 2), "utf-8");

  const now = new Date().toISOString();
  const patternId = `exp-${slug}`;

  params.patterns.savePattern({
    id: patternId,
    category: params.category,
    designPurpose: `Experiment: ${params.name}`,
    visualDescription: `Sandboxed ${params.mode} prototype (${slug}).`,
    suitableIndustries: params.suitableIndustries ?? ["general"],
    technicalImplementation: `Layers executed: ${evaluation.coverage.layersExecuted.join(", ")}`,
    dependencies: [],
    sourceProvenance: `Experiment Lab (${sandboxDir})`,
    licensingStatus: "MIT (Original Experiment)",
    performanceCharacteristics: `Static performance score: ${evaluation.scores.performance}/100`,
    accessibilityConsiderations: `Static accessibility score: ${evaluation.scores.accessibility}/100`,
    responsiveBehavior: "Static AST check only (browser not run).",
    knownLimitations: evaluation.coverage.untestedAreas.join("; "),
    testedExample: params.code.slice(0, 1200),
    validationStatus: passed ? "validated" : "failed",
    version: 1,
    updatedAt: now,
  });

  params.store.logAudit(passed ? "experiment_validated" : "experiment_failed", "experiment-lab", null, {
    patternId,
    score: evaluation.compositeScore,
    criticalCount: criticals.length,
    runtimeVerified: false,
  });

  return {
    passed,
    blockedBySandbox: false,
    runtimeVerified: false,
    patternId,
    sandboxPath: sandboxDir,
    evaluation,
  };
}

/**
 * Full browser-verified experiment runner using Playwright (network-sandboxed).
 * An experiment is ONLY labeled runtime-verified when actual browser evidence exists.
 */
export async function runDesignExperimentWithBrowser(params: {
  store: KnowledgeStore;
  patterns: PatternLibrary;
  name: string;
  category: PatternCategory;
  mode: DesignModeId;
  code: string;
  suitableIndustries?: string[];
  workspaceRoot?: string;
}): Promise<{
  passed: boolean;
  blockedBySandbox: boolean;
  runtimeVerified: boolean;
  patternId?: string;
  sandboxPath?: string;
  browserEvidence?: BrowserInspectionEvidence;
  evaluation?: ReturnType<typeof evaluateUiLayered>;
  securityViolations?: string[];
}> {
  const slug = params.name.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "experiment";
  const sandboxDir = path.resolve(params.workspaceRoot ?? process.cwd(), "experiments", slug);

  const securityViolations = DANGEROUS_PATTERNS.filter(([rx]) => rx.test(params.code)).map(([, msg]) => msg);
  if (securityViolations.length > 0) {
    params.store.logAudit("experiment_blocked_sandbox", "experiment-lab", null, { name: params.name, securityViolations });
    return { passed: false, blockedBySandbox: true, runtimeVerified: false, securityViolations };
  }

  fs.mkdirSync(sandboxDir, { recursive: true });
  fs.writeFileSync(path.join(sandboxDir, "index.html"), params.code, "utf-8");

  const browserEvidence = await runPlaywrightInspection({
    html: params.code,
    outputDir: path.join(sandboxDir, "screenshots"),
    sandboxNetwork: true,
  });

  const evaluation = evaluateUiLayered({
    code: params.code,
    mode: params.mode,
    platform: "web",
    browserTelemetry: browserEvidence.runtimeVerified
      ? {
          testedViewports: browserEvidence.viewportsTested,
          consoleErrors: [...browserEvidence.consoleErrors, ...browserEvidence.pageErrors],
          screenshotPaths: browserEvidence.screenshotPaths,
          lcpMs: browserEvidence.metrics.loadMs || browserEvidence.metrics.domContentLoadedMs,
          webglContextLostHandled: browserEvidence.metrics.webglContextRecovered ?? undefined,
          functionalChecksPassed: browserEvidence.metrics.scrollWorked ? ["scroll", "keyboard-tab"] : [],
        }
      : undefined,
  });

  fs.writeFileSync(path.join(sandboxDir, "browser-evidence.json"), JSON.stringify(browserEvidence, null, 2), "utf-8");
  fs.writeFileSync(path.join(sandboxDir, "evaluation.json"), JSON.stringify(evaluation, null, 2), "utf-8");

  const criticals = evaluation.findings.filter((f) => f.severity === "critical");
  const hasRuntimeErrors = browserEvidence.consoleErrors.length > 0 || browserEvidence.pageErrors.length > 0;
  const passed =
    criticals.length === 0 &&
    !hasRuntimeErrors &&
    evaluation.compositeScore >= 70 &&
    browserEvidence.metrics.horizontalOverflowMobilePx === 0;

  const patternId = `exp-${slug}`;
  params.patterns.savePattern({
    id: patternId,
    category: params.category,
    designPurpose: `Browser-Tested Experiment: ${params.name}`,
    visualDescription: `Playwright-verified ${params.mode} prototype (${slug}).`,
    suitableIndustries: params.suitableIndustries ?? ["general"],
    technicalImplementation: `Layers: ${evaluation.coverage.layersExecuted.join(", ")}. Viewports: ${browserEvidence.viewportsTested.join(", ") || "none"}.`,
    dependencies: [],
    sourceProvenance: `Playwright Experiment Lab (${sandboxDir})`,
    licensingStatus: "MIT (Original Experiment)",
    performanceCharacteristics: `DCL ${browserEvidence.metrics.domContentLoadedMs}ms, Load ${browserEvidence.metrics.loadMs}ms`,
    accessibilityConsiderations: `Missing alt: ${browserEvidence.metrics.missingAltImages}, Small mobile targets: ${browserEvidence.metrics.smallTapTargetsMobile}`,
    responsiveBehavior: `Desktop overflow ${browserEvidence.metrics.horizontalOverflowDesktopPx}px, Mobile overflow ${browserEvidence.metrics.horizontalOverflowMobilePx}px`,
    knownLimitations: browserEvidence.runtimeVerified ? "Playwright sandboxed verification complete." : `Browser unverified: ${browserEvidence.error || "unknown"}`,
    testedExample: params.code.slice(0, 1200),
    validationStatus: passed && browserEvidence.runtimeVerified ? "validated" : "failed",
    version: 1,
    updatedAt: new Date().toISOString(),
  });

  params.store.logAudit(passed ? "experiment_runtime_validated" : "experiment_runtime_failed", "playwright-lab", null, {
    patternId,
    runtimeVerified: browserEvidence.runtimeVerified,
    score: evaluation.compositeScore,
    screenshots: browserEvidence.screenshotPaths.length,
  });

  return {
    passed,
    blockedBySandbox: false,
    runtimeVerified: browserEvidence.runtimeVerified,
    patternId,
    sandboxPath: sandboxDir,
    browserEvidence,
    evaluation,
  };
}
