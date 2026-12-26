import { DesignModeId } from "./modes.js";
import {
  evaluateUiLayered,
  LayeredEvaluationResult,
} from "./evaluation/layeredEvaluator.js";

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
  layered?: LayeredEvaluationResult;
}

export function auditUiCode(params: {
  code: string;
  mode: DesignModeId;
  platform: "web" | "android";
}): AuditResult {
  const layered = evaluateUiLayered(params);
  return {
    mode: layered.mode,
    score: layered.compositeScore,
    grade: layered.grade,
    issues: layered.findings.map((f) => ({
      severity: f.severity,
      rule: f.rule,
      detail: `[${f.layer} | ${f.confidence} confidence] ${f.evidence}`,
      fix: f.fix,
    })),
    passedChecks: layered.passedEvidence.map((p) => `[${p.layer}] ${p.detail}`),
    layered,
  };
}
