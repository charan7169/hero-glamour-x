import crypto from "node:crypto";
import { KnowledgeStore } from "../knowledge/store.js";
import { searchMotionRecipes } from "../patterns/v4Recipes.js";

export type AiProviderId =
  | "host-assisted"
  | "gemini-api"
  | "openai-api"
  | "anthropic-api"
  | "deterministic-fallback";

export interface AiProviderInfo {
  id: AiProviderId;
  configured: boolean;
  requiresPaidApi: boolean;
  supportsReasoning: boolean;
  supportsVision: boolean;
  supportsEmbeddings: boolean;
  note: string;
}

export interface HostReasoningTask {
  taskId: string;
  projectId: string | null;
  objective: string;
  taskType: "creative-direction" | "visual-analysis" | "recipe-generation" | "research-synthesis" | "self-correction";
  retrievedKnowledgeIds: string[];
  availableRecipeIds: string[];
  evidenceRequirements: string[];
  expectedOutput: string;
  validationCriteria: string[];
  status: "pending" | "submitted_unverified" | "validated";
  submittedBy: string | null;
  submittedResult: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export function getAiProviderStatus() {
  const providers: AiProviderInfo[] = [
    {
      id: "host-assisted",
      configured: true,
      requiresPaidApi: false,
      supportsReasoning: true,
      supportsVision: true,
      supportsEmbeddings: false,
      note: "Default zero-additional-cost mode: ChatGPT, Antigravity, or Claude acts as the reasoning & vision layer.",
    },
    {
      id: "gemini-api",
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      requiresPaidApi: false,
      supportsReasoning: true,
      supportsVision: true,
      supportsEmbeddings: true,
      note: "Optional Gemini API (never auto-invoked without explicit configuration).",
    },
    {
      id: "openai-api",
      configured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      requiresPaidApi: true,
      supportsReasoning: true,
      supportsVision: true,
      supportsEmbeddings: true,
      note: "Optional OpenAI API (disabled unless explicitly configured & approved).",
    },
    {
      id: "anthropic-api",
      configured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      requiresPaidApi: true,
      supportsReasoning: true,
      supportsVision: true,
      supportsEmbeddings: false,
      note: "Optional Anthropic API (disabled unless explicitly configured & approved).",
    },
    {
      id: "deterministic-fallback",
      configured: true,
      requiresPaidApi: false,
      supportsReasoning: false,
      supportsVision: false,
      supportsEmbeddings: true,
      note: "Always-available lexical-semantic + domain taxonomy fallback.",
    },
  ];

  return {
    defaultProvider: "host-assisted" as AiProviderId,
    zeroAdditionalCostMode: true,
    silentPaidFallback: false,
    providers,
  };
}

export class HostReasoningOrchestrator {
  constructor(private readonly store: KnowledgeStore) {
    this.initTable();
  }

  private initTable() {
    this.store.getRawDb().exec(`
      CREATE TABLE IF NOT EXISTS host_reasoning_tasks (
        task_id TEXT PRIMARY KEY,
        project_id TEXT,
        objective TEXT NOT NULL,
        task_type TEXT NOT NULL,
        retrieved_knowledge_json TEXT NOT NULL,
        available_recipes_json TEXT NOT NULL,
        evidence_requirements_json TEXT NOT NULL,
        expected_output TEXT NOT NULL,
        validation_criteria_json TEXT NOT NULL,
        status TEXT NOT NULL,
        submitted_by TEXT,
        submitted_result_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  }

  public async createTask(params: {
    objective: string;
    taskType: HostReasoningTask["taskType"];
    projectId?: string | null;
    expectedOutput?: string;
    evidenceRequirements?: string[];
    validationCriteria?: string[];
  }): Promise<HostReasoningTask> {
    const retrieval = await this.store.retrieveHybridWithAbstentionAsync({
      query: params.objective,
      topK: 5,
      projectId: params.projectId ?? null,
    });
    const recipes = searchMotionRecipes(params.objective, 5);
    const now = new Date().toISOString();
    const task: HostReasoningTask = {
      taskId: `htask-${crypto.randomUUID().slice(0, 10)}`,
      projectId: params.projectId ?? null,
      objective: params.objective,
      taskType: params.taskType,
      retrievedKnowledgeIds: retrieval.hits.map((h) => h.item.id),
      availableRecipeIds: recipes.map((r) => r.id),
      evidenceRequirements: params.evidenceRequirements ?? [
        "Cite retrieved knowledge IDs and individual reference URLs.",
        "Distinguish observed facts from inferred implementation.",
      ],
      expectedOutput: params.expectedOutput ?? "Structured JSON implementation plan or visual analysis.",
      validationCriteria: params.validationCriteria ?? [
        "Honors prefers-reduced-motion and WCAG 2.2 AA contrast.",
        "Avoids generic dark-mode/bento defaults unless justified by brief.",
      ],
      status: "pending",
      submittedBy: null,
      submittedResult: null,
      createdAt: now,
      updatedAt: now,
    };

    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO host_reasoning_tasks (
          task_id, project_id, objective, task_type,
          retrieved_knowledge_json, available_recipes_json,
          evidence_requirements_json, expected_output,
          validation_criteria_json, status, submitted_by,
          submitted_result_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        task.taskId,
        task.projectId,
        task.objective,
        task.taskType,
        JSON.stringify(task.retrievedKnowledgeIds),
        JSON.stringify(task.availableRecipeIds),
        JSON.stringify(task.evidenceRequirements),
        task.expectedOutput,
        JSON.stringify(task.validationCriteria),
        task.status,
        task.submittedBy,
        null,
        task.createdAt,
        task.updatedAt
      );

    this.store.logAudit("host_reasoning_task_created", "orchestrator", task.projectId, {
      taskId: task.taskId,
      taskType: task.taskType,
    });
    return task;
  }

  public submitResult(params: {
    taskId: string;
    submittedBy: string;
    result: Record<string, unknown>;
    callerProjectId?: string | null;
  }) {
    const row = this.store
      .getRawDb()
      .prepare("SELECT * FROM host_reasoning_tasks WHERE task_id = ?")
      .get(params.taskId) as Record<string, unknown> | undefined;
    if (!row) throw new Error(`Host reasoning task "${params.taskId}" not found.`);
    const projectId = row.project_id ? String(row.project_id) : null;
    this.store.authorizeProjectAccess(projectId, params.callerProjectId);

    const now = new Date().toISOString();
    this.store
      .getRawDb()
      .prepare(`
        UPDATE host_reasoning_tasks
        SET status = 'submitted_unverified', submitted_by = ?, submitted_result_json = ?, updated_at = ?
        WHERE task_id = ?
      `)
      .run(params.submittedBy, JSON.stringify(params.result), now, params.taskId);

    this.store.logAudit("host_reasoning_result_submitted", params.submittedBy, projectId, {
      taskId: params.taskId,
      status: "submitted_unverified",
    });

    return {
      taskId: params.taskId,
      status: "submitted_unverified",
      submittedBy: params.submittedBy,
      autoPromoted: false,
      note: "Host AI output is stored as candidate unverified data until runtime or human validation passes.",
    };
  }

  public getTask(taskId: string, callerProjectId?: string | null): HostReasoningTask | null {
    const row = this.store
      .getRawDb()
      .prepare("SELECT * FROM host_reasoning_tasks WHERE task_id = ?")
      .get(taskId) as Record<string, unknown> | undefined;
    if (!row) return null;
    const projectId = row.project_id ? String(row.project_id) : null;
    this.store.authorizeProjectAccess(projectId, callerProjectId);
    return {
      taskId: String(row.task_id),
      projectId,
      objective: String(row.objective),
      taskType: row.task_type as HostReasoningTask["taskType"],
      retrievedKnowledgeIds: JSON.parse(String(row.retrieved_knowledge_json)),
      availableRecipeIds: JSON.parse(String(row.available_recipes_json)),
      evidenceRequirements: JSON.parse(String(row.evidence_requirements_json)),
      expectedOutput: String(row.expected_output),
      validationCriteria: JSON.parse(String(row.validation_criteria_json)),
      status: row.status as HostReasoningTask["status"],
      submittedBy: row.submitted_by ? String(row.submitted_by) : null,
      submittedResult: row.submitted_result_json ? JSON.parse(String(row.submitted_result_json)) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }
}
