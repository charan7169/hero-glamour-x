import crypto from "node:crypto";
import { KnowledgeStore } from "../knowledge/store.js";

export interface UserPreference {
  id: string;
  scope: "global" | "project";
  projectId: string | null;
  key: string;
  value: string;
  source: "approved" | "rejected" | "feedback" | "explicit";
  contextualRule: "always" | "creative-showcase-only";
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

const CONSERVATIVE_INDUSTRIES = /healthcare|medical|hospital|clinic|banking|government|legal|compliance|fintech-enterprise/i;

export class UserPreferenceStore {
  constructor(private readonly store: KnowledgeStore) {
    this.initTable();
  }

  private initTable() {
    this.store.getRawDb().exec(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        id TEXT PRIMARY KEY,
        scope TEXT NOT NULL,
        project_id TEXT,
        pref_key TEXT NOT NULL,
        pref_value TEXT NOT NULL,
        source TEXT NOT NULL,
        contextual_rule TEXT NOT NULL DEFAULT 'always',
        enabled INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS learning_goals (
        id TEXT PRIMARY KEY,
        goal TEXT NOT NULL,
        target_capability TEXT NOT NULL,
        status TEXT NOT NULL,
        evidence_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  }

  public setPreference(params: {
    id?: string;
    scope: "global" | "project";
    projectId?: string | null;
    key: string;
    value: string;
    source: UserPreference["source"];
    contextualRule?: UserPreference["contextualRule"];
    enabled?: boolean;
  }): UserPreference {
    const now = new Date().toISOString();
    const projectId = params.scope === "project" ? (params.projectId ?? "default") : null;
    const id =
      params.id ??
      `pref-${crypto.createHash("sha1").update(`${params.scope}:${projectId ?? "global"}:${params.key}`).digest("hex").slice(0, 10)}`;

    const existing = this.store
      .getRawDb()
      .prepare("SELECT created_at FROM user_preferences WHERE id = ?")
      .get(id) as { created_at: string } | undefined;

    const contextualRule =
      params.contextualRule ??
      (/webgl|cinematic|brutal|dark|3d|shader/i.test(`${params.key} ${params.value}`)
        ? "creative-showcase-only"
        : "always");

    const enabled = params.enabled ?? true;
    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO user_preferences (
          id, scope, project_id, pref_key, pref_value, source, contextual_rule, enabled, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          pref_value=excluded.pref_value,
          source=excluded.source,
          contextual_rule=excluded.contextual_rule,
          enabled=excluded.enabled,
          updated_at=excluded.updated_at
      `)
      .run(
        id,
        params.scope,
        projectId,
        params.key,
        params.value,
        params.source,
        contextualRule,
        enabled ? 1 : 0,
        existing?.created_at ?? now,
        now
      );

    this.store.logAudit("user_preference_saved", "user", projectId, { id, key: params.key, contextualRule });

    return {
      id,
      scope: params.scope,
      projectId,
      key: params.key,
      value: params.value,
      source: params.source,
      contextualRule,
      enabled,
      createdAt: existing?.created_at ?? now,
      updatedAt: now,
    };
  }

  public listPreferences(params?: { projectId?: string | null; enabledOnly?: boolean }): UserPreference[] {
    const rows = this.store
      .getRawDb()
      .prepare("SELECT * FROM user_preferences ORDER BY updated_at DESC")
      .all() as Array<Record<string, unknown>>;

    return rows
      .map((r) => ({
        id: String(r.id),
        scope: r.scope as "global" | "project",
        projectId: r.project_id ? String(r.project_id) : null,
        key: String(r.pref_key),
        value: String(r.pref_value),
        source: r.source as UserPreference["source"],
        contextualRule: r.contextual_rule as UserPreference["contextualRule"],
        enabled: Number(r.enabled) === 1,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      }))
      .filter((p) => (params?.enabledOnly ? p.enabled : true))
      .filter((p) => p.scope === "global" || (params?.projectId && p.projectId === params.projectId));
  }

  public togglePreference(id: string, enabled: boolean): boolean {
    const res = this.store
      .getRawDb()
      .prepare("UPDATE user_preferences SET enabled = ?, updated_at = ? WHERE id = ?")
      .run(enabled ? 1 : 0, new Date().toISOString(), id);
    return Number(res.changes) > 0;
  }

  public removePreference(id: string): boolean {
    const res = this.store.getRawDb().prepare("DELETE FROM user_preferences WHERE id = ?").run(id);
    return Number(res.changes) > 0;
  }

  /**
   * Resolves preferences contextually: creative-showcase-only global prefs (e.g. dark brutalism / WebGL)
   * are NOT forced onto conservative domains like healthcare/clinical unless project-scoped.
   */
  public resolveForContext(industry: string, projectId?: string | null) {
    const active = this.listPreferences({ projectId, enabledOnly: true });
    const isConservative = CONSERVATIVE_INDUSTRIES.test(industry);

    const applied: UserPreference[] = [];
    const heldBack: Array<{ preference: UserPreference; reason: string }> = [];

    for (const pref of active) {
      if (pref.scope === "global" && pref.contextualRule === "creative-showcase-only" && isConservative) {
        heldBack.push({
          preference: pref,
          reason: `Held back global creative-showcase preference "${pref.key}" because industry "${industry}" prioritizes clinical/high-trust readability.`,
        });
      } else {
        applied.push(pref);
      }
    }

    return { applied, heldBack };
  }

  public createLearningGoal(goal: string, targetCapability: string) {
    const id = `goal-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    this.store
      .getRawDb()
      .prepare("INSERT INTO learning_goals (id, goal, target_capability, status, evidence_json, created_at, updated_at) VALUES (?, ?, ?, 'active', '[]', ?, ?)")
      .run(id, goal, targetCapability, now, now);
    this.store.logAudit("learning_goal_created", "user", null, { id, goal, targetCapability });
    return { id, goal, targetCapability, status: "active", createdAt: now };
  }

  public listLearningGoals() {
    const rows = this.store
      .getRawDb()
      .prepare("SELECT * FROM learning_goals ORDER BY created_at DESC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      goal: String(r.goal),
      targetCapability: String(r.target_capability),
      status: String(r.status),
      evidence: JSON.parse(String(r.evidence_json)),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }
}
