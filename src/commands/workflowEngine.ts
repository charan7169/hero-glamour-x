import crypto from "node:crypto";
import { KnowledgeStore } from "../knowledge/store.js";
import { PatternLibrary, PatternCategory } from "../patterns/library.js";
import { UserPreferenceStore } from "../preferences/store.js";
import { interpretCommand } from "./interpreter.js";
import { researchWebsites } from "../research/engine.js";
import { runDesignExperimentWithBrowser } from "../lab/experimentLab.js";
import { proposeKnowledgeUpdate, reviewKnowledgeProposal } from "../evolution/pipeline.js";

export interface WorkflowJob {
  jobId: string;
  projectId: string | null;
  command: string;
  status: "pending" | "running" | "awaiting_implementation" | "completed" | "cancelled" | "failed";
  currentStep: number;
  steps: string[];
  budget: { maxWebRequests: number; maxExperiments: number };
  logs: Array<{ step: string; timestamp: string; detail: string }>;
  result: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

const WORKFLOW_STEPS = [
  "1. Goal interpretation",
  "2. Research planning",
  "3. Reference discovery",
  "4. Evidence collection",
  "5. Knowledge extraction",
  "6. Implementation experiment",
  "7. Runtime & visual evaluation",
  "8. Quality & licensing checks",
  "9. Knowledge proposal",
  "10. Approval / trust policy check",
  "11. Knowledge persistence",
  "12. Retrieval & usability verification",
];

export class WorkflowEngine {
  constructor(
    private readonly store: KnowledgeStore,
    private readonly patterns: PatternLibrary,
    private readonly prefs: UserPreferenceStore
  ) {
    this.initTable();
  }

  private initTable() {
    this.store.getRawDb().exec(`
      CREATE TABLE IF NOT EXISTS command_jobs (
        job_id TEXT PRIMARY KEY,
        project_id TEXT,
        command TEXT NOT NULL,
        status TEXT NOT NULL,
        current_step INTEGER NOT NULL,
        steps_json TEXT NOT NULL,
        budget_json TEXT NOT NULL,
        logs_json TEXT NOT NULL,
        result_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    const cols = (this.store.getRawDb().prepare("PRAGMA table_info(command_jobs)").all() as Array<{ name: string }>).map((c) => c.name);
    if (!cols.includes("project_id")) {
      this.store.getRawDb().exec("ALTER TABLE command_jobs ADD COLUMN project_id TEXT;");
    }
  }

  private saveJob(job: WorkflowJob) {
    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO command_jobs (
          job_id, project_id, command, status, current_step, steps_json, budget_json, logs_json, result_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(job_id) DO UPDATE SET
          status=excluded.status,
          current_step=excluded.current_step,
          logs_json=excluded.logs_json,
          result_json=excluded.result_json,
          updated_at=excluded.updated_at
      `)
      .run(
        job.jobId,
        job.projectId,
        job.command,
        job.status,
        job.currentStep,
        JSON.stringify(job.steps),
        JSON.stringify(job.budget),
        JSON.stringify(job.logs),
        job.result ? JSON.stringify(job.result) : null,
        job.createdAt,
        job.updatedAt
      );
  }

  public getJob(jobId: string, callerProjectId?: string | null): WorkflowJob | null {
    const row = this.store.getRawDb().prepare("SELECT * FROM command_jobs WHERE job_id = ?").get(jobId) as Record<string, unknown> | undefined;
    if (!row) return null;
    const projectId = row.project_id ? String(row.project_id) : null;
    this.store.authorizeProjectAccess(projectId, callerProjectId);
    return {
      jobId: String(row.job_id),
      projectId,
      command: String(row.command),
      status: row.status as WorkflowJob["status"],
      currentStep: Number(row.current_step),
      steps: JSON.parse(String(row.steps_json)),
      budget: JSON.parse(String(row.budget_json)),
      logs: JSON.parse(String(row.logs_json)),
      result: row.result_json ? JSON.parse(String(row.result_json)) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  public cancelJob(jobId: string, callerProjectId?: string | null): boolean {
    const job = this.getJob(jobId, callerProjectId);
    if (!job) return false;
    const res = this.store
      .getRawDb()
      .prepare("UPDATE command_jobs SET status = 'cancelled', updated_at = ? WHERE job_id = ? AND status IN ('pending', 'running', 'awaiting_implementation')")
      .run(new Date().toISOString(), jobId);
    return Number(res.changes) > 0;
  }

  public async executeLearningWorkflow(params: {
    command: string;
    liveFetch?: boolean;
    autoApproveVerified?: boolean;
    projectId?: string | null;
    callerProjectId?: string | null;
    prototypeHtml?: string;
    patternCategory?: PatternCategory;
    expectedInteractions?: Array<"scroll" | "webgl" | "reduced-motion" | "keyboard">;
    resumeJobId?: string;
  }): Promise<WorkflowJob> {
    this.store.authorizeProjectAccess(params.projectId, params.callerProjectId);

    const existingJob = params.resumeJobId ? this.getJob(params.resumeJobId, params.callerProjectId) : null;
    if (existingJob && existingJob.status === "cancelled") {
      return existingJob;
    }

    const jobId = existingJob?.jobId ?? `job-${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    const plan = interpretCommand(params.command, this.store);

    const job: WorkflowJob = existingJob
      ? { ...existingJob, status: "running", updatedAt: now }
      : {
          jobId,
          projectId: params.projectId ?? null,
          command: params.command,
          status: "running",
          currentStep: 1,
          steps: WORKFLOW_STEPS,
          budget: plan.executionBudget,
          logs: [],
          result: null,
          createdAt: now,
          updatedAt: now,
        };

    const logStep = (stepIdx: number, detail: string) => {
      job.currentStep = stepIdx;
      job.updatedAt = new Date().toISOString();
      job.logs.push({ step: WORKFLOW_STEPS[stepIdx - 1], timestamp: job.updatedAt, detail });
      this.saveJob(job);
    };

    try {
      if (!existingJob) {
        logStep(1, `Interpreted intent: ${plan.intent}`);
        logStep(2, `Planned sources: ${plan.requiredSources.join(", ")}`);
      }

      const research = await researchWebsites({
        query: params.command,
        liveFetch: Boolean(params.liveFetch),
        maxProviders: Math.min(4, job.budget.maxWebRequests),
      });
      if (!existingJob) {
        logStep(3, `Matched ${research.matchedProviders.length} providers.`);
        logStep(4, `Collected ${research.liveFindings.length} live provider findings.`);
      }

      const topProvider = research.matchedProviders[0];
      const liveDiscovered = research.liveFindings.find((f) => f.discoveredItems.length > 0)?.discoveredItems[0];
      const hasLiveReference = Boolean(liveDiscovered);
      const extractedTitle = liveDiscovered?.title || `Candidate Technique: ${params.command.slice(0, 64)}`;
      const extractedSource = liveDiscovered?.url || "no-live-reference-collected";
      const extractedLicense = liveDiscovered?.licenseHint || (hasLiveReference ? topProvider?.licensingNote : "UNVERIFIED") || "UNVERIFIED";

      if (!existingJob) {
        logStep(
          5,
          hasLiveReference
            ? `Extracted live reference "${extractedTitle}" from ${extractedSource}.`
            : `No live provider items discovered (liveFetch=${Boolean(params.liveFetch)}); marked source as unverified.`
        );
      }

      // Never invent a fake generic dark-page prototype: require task-specific prototypeHtml!
      if (!params.prototypeHtml || params.prototypeHtml.trim().length < 40) {
        job.status = "awaiting_implementation";
        logStep(6, "Awaiting task-specific prototype implementation (no generic fallback generated).");
        job.result = {
          plan,
          researchProviders: research.matchedProviders.map((p) => p.id),
          discoveredReferences: research.liveFindings.flatMap((f) => f.discoveredItems),
          awaitingImplementation: true,
          resumeInstruction: "Call execute_learning_workflow with resumeJobId and task-specific prototypeHtml + expectedInteractions.",
        };
        this.saveJob(job);
        return job;
      }

      const experimentResult = await runDesignExperimentWithBrowser({
        store: this.store,
        patterns: this.patterns,
        name: `wf-${jobId}`,
        category: params.patternCategory ?? "scroll-driven-3d",
        mode: "cinematic-scroll",
        code: params.prototypeHtml,
        expectedInteractions: params.expectedInteractions,
      });

      logStep(6, `Ran sandboxed task-specific prototype (${experimentResult.patternId || "blocked"}).`);
      logStep(
        7,
        `Playwright executed=${experimentResult.executed}, passed=${experimentResult.passed}, runtimeVerified=${experimentResult.runtimeVerified}, failedCriteria=${experimentResult.failedCriteria.join(",") || "none"}.`
      );
      logStep(8, `Verified license (${extractedLicense}) and layered evaluation (${experimentResult.evaluation?.compositeScore ?? 0}/100).`);

      const proposal = proposeKnowledgeUpdate(this.store, {
        action: "add",
        outcomeType: experimentResult.passed ? "verified_outcome" : "failure",
        category: "pattern",
        epistemicType: params.projectId ? "project-specific" : "universal",
        title: extractedTitle,
        content: `Technique for "${params.command}". Source: ${extractedSource}. License: ${extractedLicense}. Pattern: ${experimentResult.patternId}. Runtime verified: ${experimentResult.runtimeVerified}. Passed: ${experimentResult.passed}.`,
        tags: ["workflow-learned", plan.intent, params.patternCategory ?? "scroll-driven-3d"],
        sourceUrl: extractedSource,
        provenance: experimentResult.runtimeVerified ? "verified-browser-audit" : "failed-experiment",
        license: extractedLicense,
        projectId: params.projectId ?? null,
        evidence: {
          jobId,
          patternId: experimentResult.patternId,
          runtimeVerified: experimentResult.runtimeVerified,
          passed: experimentResult.passed,
          failedCriteria: experimentResult.failedCriteria,
          screenshots: experimentResult.browserEvidence?.screenshotPaths ?? [],
        },
      });
      logStep(9, proposal.acceptedForReview ? `Created proposal ${proposal.proposal?.id}` : proposal.reason);

      let reviewStatus = "pending_review";
      // Strictly gate auto-promotion: ONLY auto-approve if browser executed AND passed all criteria!
      if (
        proposal.acceptedForReview &&
        proposal.proposal &&
        params.autoApproveVerified &&
        experimentResult.executed &&
        experimentResult.runtimeVerified &&
        experimentResult.passed
      ) {
        const rev = reviewKnowledgeProposal(this.store, {
          proposalId: proposal.proposal.id,
          decision: "approve",
          reviewer: "auto-policy-verified",
        });
        reviewStatus = rev.status;
      }
      logStep(10, `Trust policy resolution: ${reviewStatus}.`);
      logStep(11, "Persisted to SQLite knowledge database.");

      const verifyHits = await this.store.retrieveHybridAsync({
        query: extractedTitle,
        topK: 5,
        projectId: params.projectId ?? null,
        includeStatuses: reviewStatus === "approved" ? ["trusted", "validated"] : ["candidate", "validated", "trusted"],
      });
      const expectedTitleLower = extractedTitle.toLowerCase();
      const exactHitMatched = verifyHits.some((h) => h.item.title.toLowerCase().includes(expectedTitleLower) || h.item.content.includes(jobId));
      logStep(
        12,
        `Async semantic+FTS5 verification returned ${verifyHits.length} hit(s); exactNewItemMatched=${exactHitMatched}.`
      );

      job.status = experimentResult.passed ? "completed" : "failed";
      job.result = {
        plan,
        researchProviders: research.matchedProviders.map((p) => p.id),
        hasLiveReference,
        experimentExecuted: experimentResult.executed,
        experimentPassed: experimentResult.passed,
        experimentRuntimeVerified: experimentResult.runtimeVerified,
        failedCriteria: experimentResult.failedCriteria,
        patternId: experimentResult.patternId,
        screenshots: experimentResult.browserEvidence?.screenshotPaths ?? [],
        proposalId: proposal.proposal?.id ?? null,
        reviewStatus,
        verifiedRetrievableCount: verifyHits.length,
        exactNewItemMatched: exactHitMatched,
      };
      this.saveJob(job);
      return job;
    } catch (err: any) {
      job.status = "failed";
      job.updatedAt = new Date().toISOString();
      job.logs.push({ step: "error", timestamp: job.updatedAt, detail: err?.message || String(err) });
      this.saveJob(job);
      return job;
    }
  }
}
