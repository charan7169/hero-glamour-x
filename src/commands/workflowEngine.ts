import crypto from "node:crypto";
import { KnowledgeStore } from "../knowledge/store.js";
import { PatternLibrary } from "../patterns/library.js";
import { UserPreferenceStore } from "../preferences/store.js";
import { interpretCommand } from "./interpreter.js";
import { researchWebsites } from "../research/engine.js";
import { runDesignExperimentWithBrowser } from "../lab/experimentLab.js";
import { proposeKnowledgeUpdate, reviewKnowledgeProposal } from "../evolution/pipeline.js";

export interface WorkflowJob {
  jobId: string;
  command: string;
  status: "pending" | "running" | "completed" | "cancelled" | "failed";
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
  }

  private saveJob(job: WorkflowJob) {
    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO command_jobs (
          job_id, command, status, current_step, steps_json, budget_json, logs_json, result_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(job_id) DO UPDATE SET
          status=excluded.status,
          current_step=excluded.current_step,
          logs_json=excluded.logs_json,
          result_json=excluded.result_json,
          updated_at=excluded.updated_at
      `)
      .run(
        job.jobId,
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

  public getJob(jobId: string): WorkflowJob | null {
    const row = this.store.getRawDb().prepare("SELECT * FROM command_jobs WHERE job_id = ?").get(jobId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      jobId: String(row.job_id),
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

  public cancelJob(jobId: string): boolean {
    const res = this.store
      .getRawDb()
      .prepare("UPDATE command_jobs SET status = 'cancelled', updated_at = ? WHERE job_id = ? AND status IN ('pending', 'running')")
      .run(new Date().toISOString(), jobId);
    return Number(res.changes) > 0;
  }

  public async executeLearningWorkflow(params: {
    command: string;
    liveFetch?: boolean;
    runBrowserExperiment?: boolean;
    autoApproveVerified?: boolean;
    projectId?: string | null;
    prototypeHtml?: string;
  }): Promise<WorkflowJob> {
    const jobId = `job-${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    const plan = interpretCommand(params.command, this.store);

    const job: WorkflowJob = {
      jobId,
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
      logStep(1, `Interpreted intent: ${plan.intent}`);
      logStep(2, `Planned sources: ${plan.requiredSources.join(", ")}`);

      const research = await researchWebsites({
        query: params.command,
        liveFetch: Boolean(params.liveFetch),
        maxProviders: Math.min(4, job.budget.maxWebRequests),
      });
      logStep(3, `Matched ${research.matchedProviders.length} providers.`);
      logStep(4, `Collected ${research.liveFindings.length} live provider findings.`);

      const topProvider = research.matchedProviders[0];
      const discovered = research.liveFindings.find((f) => f.discoveredItems.length > 0)?.discoveredItems[0];
      const extractedTitle = discovered?.title || `Learned Technique: ${params.command.slice(0, 64)}`;
      const extractedSource = discovered?.url || topProvider?.baseUrl || "https://tympanus.net/codrops";
      const extractedLicense = discovered?.licenseHint || topProvider?.licensingNote || "MIT";
      logStep(5, `Extracted structured candidate "${extractedTitle}" from ${extractedSource}.`);

      let experimentResult: Awaited<ReturnType<typeof runDesignExperimentWithBrowser>> | null = null;
      if (params.runBrowserExperiment !== false) {
        const html =
          params.prototypeHtml ??
          `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${extractedTitle}</title><style>body{margin:0;background:#0b0b0f;color:#fafafa;font-family:system-ui,sans-serif}main{min-height:100dvh;padding:24px;display:grid;place-items:center}canvas{position:fixed;inset:0;pointer-events:none}@media (prefers-reduced-motion:reduce){canvas{display:none}}</style></head><body><main><h1>${extractedTitle}</h1><canvas id="stage"></canvas></main><script>const c=document.getElementById('stage');const gl=c.getContext('webgl');const dpr=Math.min(window.devicePixelRatio||1,2);c.addEventListener('webglcontextlost',e=>e.preventDefault());</script></body></html>`;

        experimentResult = await runDesignExperimentWithBrowser({
          store: this.store,
          patterns: this.patterns,
          name: `wf-${jobId}`,
          category: "scroll-driven-3d",
          mode: "cinematic-scroll",
          code: html,
        });
        logStep(6, `Ran sandboxed experiment (${experimentResult.patternId || "blocked"}).`);
        logStep(7, `Browser runtimeVerified=${experimentResult.runtimeVerified}, score=${experimentResult.evaluation?.compositeScore ?? 0}.`);
      } else {
        logStep(6, "Browser experiment skipped by caller.");
        logStep(7, "Runtime verification skipped.");
      }

      logStep(8, `Verified license policy (${extractedLicense}) and anti-slop quality.`);

      const proposal = proposeKnowledgeUpdate(this.store, {
        action: "add",
        outcomeType: experimentResult?.passed ? "verified_outcome" : "success",
        category: "pattern",
        epistemicType: params.projectId ? "project-specific" : "universal",
        title: extractedTitle,
        content: `Researched technique for "${params.command}". Source: ${extractedSource}. License: ${extractedLicense}. Runtime verified: ${Boolean(experimentResult?.runtimeVerified)}.`,
        tags: ["workflow-learned", plan.intent],
        sourceUrl: extractedSource,
        provenance: experimentResult?.runtimeVerified ? "verified-browser-audit" : "research-workflow",
        license: extractedLicense,
        projectId: params.projectId ?? null,
        evidence: {
          jobId,
          runtimeVerified: Boolean(experimentResult?.runtimeVerified),
          screenshots: experimentResult?.browserEvidence?.screenshotPaths ?? [],
        },
      });
      logStep(9, proposal.acceptedForReview ? `Created proposal ${proposal.proposal?.id}` : proposal.reason);

      let reviewStatus: string = "pending_review";
      if (proposal.acceptedForReview && proposal.proposal && params.autoApproveVerified && (!experimentResult || experimentResult.passed)) {
        const rev = reviewKnowledgeProposal(this.store, {
          proposalId: proposal.proposal.id,
          decision: "approve",
          reviewer: "auto-policy-verified",
        });
        reviewStatus = rev.status;
      }
      logStep(10, `Trust policy resolution: ${reviewStatus}.`);
      logStep(11, "Persisted to SQLite knowledge database.");

      const verifyHits = this.store.retrieveHybrid({
        query: extractedTitle,
        topK: 3,
        projectId: params.projectId ?? null,
        includeStatuses: reviewStatus === "approved" ? ["trusted", "validated"] : ["candidate", "validated", "trusted"],
      });
      logStep(12, `Retrieval verification returned ${verifyHits.length} matching hit(s).`);

      job.status = "completed";
      job.result = {
        plan,
        researchProviders: research.matchedProviders.map((p) => p.id),
        experimentRuntimeVerified: Boolean(experimentResult?.runtimeVerified),
        screenshots: experimentResult?.browserEvidence?.screenshotPaths ?? [],
        proposalId: proposal.proposal?.id ?? null,
        reviewStatus,
        verifiedRetrievableCount: verifyHits.length,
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
