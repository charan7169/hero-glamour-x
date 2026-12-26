import fs from "node:fs";
import path from "node:path";
import { DesignModeId } from "../modes.js";
import { evaluateUiLayered } from "../evaluation/layeredEvaluator.js";
import { KnowledgeStore } from "../knowledge/store.js";
import { PatternLibrary, PatternCategory } from "../patterns/library.js";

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

  // Security sandbox check before writing or evaluating
  const securityViolations = DANGEROUS_PATTERNS.filter(([rx]) => rx.test(params.code)).map(([, msg]) => msg);
  if (securityViolations.length > 0) {
    params.store.logAudit("experiment_blocked_sandbox", "experiment-lab", null, {
      name: params.name,
      securityViolations,
    });
    return {
      passed: false,
      blockedBySandbox: true,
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
    responsiveBehavior: "Verified static viewport & layout AST rules.",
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
  });

  return {
    passed,
    blockedBySandbox: false,
    patternId,
    sandboxPath: sandboxDir,
    evaluation,
  };
}
