import crypto from "node:crypto";
import { KnowledgeStore } from "./store.js";
import { classifyDomainIntent } from "./domainClassifier.js";
import { isSupabaseConfigured, upsertSupabaseRow, fetchSupabaseRows } from "./supabaseSync.js";
import { V4_MOTION_RECIPES } from "../patterns/v4Recipes.js";

export type MemoryLayer = "semantic" | "episodic" | "procedural" | "preference" | "negative";

export interface MemoryRecord {
  id: string;
  layer: MemoryLayer;
  projectId: string | null;
  domain: string;
  title: string;
  content: string;
  evidence: string;
  outcome: "success" | "failure" | "neutral" | "preference";
  confidence: number;
  createdAt: string;
}

export class CognitiveMemoryEngine {
  constructor(private readonly store: KnowledgeStore) {
    this.initTable();
  }

  private initTable() {
    this.store.getRawDb().exec(`
      CREATE TABLE IF NOT EXISTS cognitive_memories (
        id TEXT PRIMARY KEY,
        layer TEXT NOT NULL,
        project_id TEXT,
        domain TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        evidence TEXT NOT NULL,
        outcome TEXT NOT NULL,
        confidence REAL NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_cog_mem_layer_domain ON cognitive_memories (layer, domain);
    `);
  }

  public recordMemory(input: Omit<MemoryRecord, "id" | "createdAt">): MemoryRecord {
    const rec: MemoryRecord = {
      id: `mem-${input.layer.slice(0, 3)}-${crypto.randomUUID().slice(0, 8)}`,
      ...input,
      createdAt: new Date().toISOString(),
    };
    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO cognitive_memories (id, layer, project_id, domain, title, content, evidence, outcome, confidence, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        rec.id,
        rec.layer,
        rec.projectId,
        rec.domain,
        rec.title,
        rec.content,
        rec.evidence,
        rec.outcome,
        rec.confidence,
        rec.createdAt
      );
    this.store.logAudit(`cognitive_memory_${rec.layer}`, "cognitive-engine", rec.projectId, {
      id: rec.id,
      domain: rec.domain,
      outcome: rec.outcome,
    });
    if (isSupabaseConfigured()) {
      void upsertSupabaseRow("cognitive_memories", {
        id: rec.id,
        layer: rec.layer,
        project_id: rec.projectId,
        domain: rec.domain,
        title: rec.title,
        content: rec.content,
        evidence: rec.evidence,
        outcome: rec.outcome,
        confidence: rec.confidence,
        created_at: rec.createdAt,
      }, "id");
    }
    return rec;
  }

  public async hydrateFromSupabase(): Promise<number> {
    if (!isSupabaseConfigured()) return 0;
    const rows = await fetchSupabaseRows<Record<string, unknown>>("cognitive_memories", "select=*");
    let restored = 0;
    const stmt = this.store.getRawDb().prepare(`
      INSERT INTO cognitive_memories (id, layer, project_id, domain, title, content, evidence, outcome, confidence, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const r of rows) {
      try {
        stmt.run(
          String(r.id),
          String(r.layer),
          r.project_id ? String(r.project_id) : null,
          String(r.domain),
          String(r.title),
          String(r.content),
          String(r.evidence),
          String(r.outcome),
          Number(r.confidence),
          String(r.created_at || new Date().toISOString())
        );
        restored += 1;
      } catch {
        // skip malformed row
      }
    }
    return restored;
  }

  public recordReflection(params: {
    projectId?: string | null;
    requested: string;
    approach: string;
    worked: string;
    failed?: string;
    evidence: string;
    isGeneralizable?: boolean;
  }) {
    const signal = classifyDomainIntent(`${params.requested} ${params.approach}`);
    const episodic = this.recordMemory({
      layer: "episodic",
      projectId: params.projectId ?? null,
      domain: signal.domain,
      title: `Reflection: ${params.requested.slice(0, 64)}`,
      content: `Approach: ${params.approach}. Worked: ${params.worked}.${params.failed ? ` Failed: ${params.failed}.` : ""}`,
      evidence: params.evidence,
      outcome: params.failed ? "neutral" : "success",
      confidence: params.isGeneralizable ? 0.78 : 0.7,
    });

    let negative: MemoryRecord | null = null;
    if (params.failed && params.failed.trim().length > 0) {
      negative = this.recordMemory({
        layer: "negative",
        projectId: params.projectId ?? null,
        domain: signal.domain,
        title: `Avoid: ${params.failed}`,
        content: `Observed failure during "${params.requested}": ${params.failed} (Evidence: ${params.evidence})`,
        evidence: params.evidence,
        outcome: "failure",
        confidence: 0.85,
      });
    }

    return {
      episodicId: episodic.id,
      negativeId: negative?.id ?? null,
      detectedDomain: signal.domain,
      scope: params.isGeneralizable ? "candidate-universal" : "project-specific",
      autoPromoted: false,
      note: "Reflection persisted to episodic/negative memory. Unverified lessons are never auto-promoted to trusted semantic knowledge.",
    };
  }

  public listNegativeMemories(domain?: string, limit = 10, projectId?: string | null): MemoryRecord[] {
    const scopeClause = projectId ? "(project_id IS NULL OR project_id = ?)" : "project_id IS NULL";
    const scopeParams: Array<string | number> = projectId ? [projectId] : [];
    const hasDomain = Boolean(domain && domain !== "general");
    const sql = hasDomain
      ? `SELECT * FROM cognitive_memories WHERE layer = 'negative' AND ${scopeClause} AND (domain = ? OR domain = 'general') ORDER BY created_at DESC LIMIT ?`
      : `SELECT * FROM cognitive_memories WHERE layer = 'negative' AND ${scopeClause} ORDER BY created_at DESC LIMIT ?`;
    const params: Array<string | number> = hasDomain
      ? [...scopeParams, String(domain), limit]
      : [...scopeParams, limit];

    const rows = this.store.getRawDb().prepare(sql).all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      layer: r.layer as MemoryLayer,
      projectId: r.project_id ? String(r.project_id) : null,
      domain: String(r.domain),
      title: String(r.title),
      content: String(r.content),
      evidence: String(r.evidence),
      outcome: r.outcome as MemoryRecord["outcome"],
      confidence: Number(r.confidence),
      createdAt: String(r.created_at),
    }));
  }

  public async detectKnowledgeGaps(brief: string, projectId?: string | null) {
    const signal = classifyDomainIntent(brief);
    const retrieval = await this.store.retrieveHybridWithAbstentionAsync({
      query: brief,
      topK: 5,
      projectId: projectId ?? null,
    });
    const negativeMemories = this.listNegativeMemories(signal.domain, 5, projectId);

    const hasDomainHit =
      signal.domain !== "general" &&
      retrieval.hits.some(
        (h) =>
          h.item.id.includes(signal.domain) ||
          h.item.tags.some((t) => t.toLowerCase().includes(signal.domain))
      );

    let recommendedAction: "answer-from-knowledge" | "conduct-research" | "run-experiment" | "abstain";
    if (retrieval.abstained || !hasDomainHit) {
      recommendedAction = "conduct-research";
    } else if (negativeMemories.length > 0 && retrieval.hits.length < 2) {
      recommendedAction = "run-experiment";
    } else {
      recommendedAction = "answer-from-knowledge";
    }

    return {
      brief,
      detectedDomain: signal.domain,
      domainConfidence: signal.confidence,
      coverageStatus: hasDomainHit ? "covered" : retrieval.abstained ? "missing" : "partial",
      matchedKnowledgeCount: retrieval.hits.length,
      relevantNegativeMemories: negativeMemories.length,
      recommendedAction,
      topMatches: retrieval.hits.slice(0, 3).map((h) => ({ id: h.item.id, title: h.item.title })),
      avoidanceReminders: negativeMemories.map((m) => m.content),
    };
  }

  public getMaturityMetrics() {
    const db = this.store.getRawDb();
    const kbTotal = Number((db.prepare("SELECT COUNT(*) as c FROM knowledge_items").get() as { c: number }).c);
    const kbTrusted = Number((db.prepare("SELECT COUNT(*) as c FROM knowledge_items WHERE validation_status IN ('trusted', 'validated')").get() as { c: number }).c);
    const memCounts = db
      .prepare("SELECT layer, COUNT(*) as c FROM cognitive_memories GROUP BY layer")
      .all() as Array<{ layer: string; c: number }>;
    let prefCount = 0;
    try {
      prefCount = Number((db.prepare("SELECT COUNT(*) as c FROM user_preferences").get() as { c: number }).c);
    } catch {
      prefCount = 0;
    }

    const byLayer: Record<string, number> = {
      semantic: kbTotal,
      episodic: 0,
      procedural: V4_MOTION_RECIPES.length,
      preference: prefCount,
      negative: 0,
    };
    for (const row of memCounts) {
      byLayer[row.layer] = (byLayer[row.layer] ?? 0) + Number(row.c);
    }

    return {
      memoryLayers: byLayer,
      validatedKnowledgeCount: kbTrusted,
      supabasePersistenceConfigured: isSupabaseConfigured(),
      embeddingMode: "lexical-semantic-v2.1-128d-with-domain-reranking",
      guarantees: {
        autoPromoteUnverified: false,
        negativeMemoryTracked: true,
        gapDetectionEnabled: true,
        projectIsolationEnforced: true,
      },
    };
  }
}
