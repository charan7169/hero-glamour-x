import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { redactSecrets } from "../security/guard.js";

export type KnowledgeCategory =
  | "usability-principle"
  | "visual-preference"
  | "project-requirement"
  | "pattern"
  | "anti-pattern"
  | "incident";

export type EpistemicType = "universal" | "contextual" | "project-specific";

export type ValidationStatus =
  | "candidate"
  | "validated"
  | "trusted"
  | "deprecated"
  | "rejected";

export interface KnowledgeItem {
  id: string;
  version: number;
  category: KnowledgeCategory;
  epistemicType: EpistemicType;
  title: string;
  content: string;
  tags: string[];
  sourceUrl: string;
  provenance: string;
  license: string;
  credibilityScore: number;
  confidence: number;
  validationStatus: ValidationStatus;
  projectId: string | null;
  contentHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectContextProfile {
  projectId: string;
  brandName: string;
  creativeDirection: string;
  audience: string;
  accessibilityConstraints: string[];
  performanceBudgets: {
    lcpMs?: number;
    clsMax?: number;
    minFps?: number;
    maxBundleKb?: number;
  };
  clientDecisions: string[];
  updatedAt: string;
}

export interface RetrievalHit {
  item: KnowledgeItem;
  score: number;
  keywordRank: number | null;
  semanticScore: number;
  matchReason: string;
}

export interface EvolutionProposal {
  id: string;
  itemId: string;
  action: "add" | "update" | "deprecate";
  outcomeType: "success" | "rejected" | "failure" | "human_feedback" | "verified_outcome";
  proposedItem: Omit<KnowledgeItem, "createdAt" | "updatedAt">;
  evidence: Record<string, unknown>;
  conflictIds: string[];
  status: "pending_review" | "approved" | "rejected" | "rolled_back";
  reviewer: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

const EMBEDDING_DIM = 128;

/**
 * Deterministic local 128-d semantic+subword embedding for zero-latency hybrid RAG.
 * Combines unigrams, bigrams, and 3-char trigrams with signed feature hashing + L2 norm.
 */
export function computeLocalEmbedding(text: string): Float32Array {
  const vec = new Float32Array(EMBEDDING_DIM);
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s:-]+/g, " ").trim();
  if (!normalized) return vec;

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const features: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    features.push(`w:${tok}`);
    if (i + 1 < tokens.length) {
      features.push(`b:${tok}_${tokens[i + 1]}`);
    }
    if (tok.length >= 4) {
      for (let c = 0; c <= tok.length - 3; c++) {
        features.push(`c:${tok.slice(c, c + 3)}`);
      }
    }
  }

  for (const feat of features) {
    const digest = crypto.createHash("sha256").update(feat).digest();
    const idx = digest.readUInt16LE(0) % EMBEDDING_DIM;
    const sign = (digest[2] & 1) === 0 ? 1 : -1;
    const weight = feat.startsWith("w:") ? 1.5 : feat.startsWith("b:") ? 1.8 : 0.6;
    vec[idx] += sign * weight;
  }

  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < EMBEDDING_DIM; i++) vec[i] /= norm;
  return vec;
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) dot += a[i] * b[i];
  return dot;
}

function normalizeHash(title: string, content: string): string {
  const norm = `${title} ${content}`.toLowerCase().replace(/\s+/g, " ").trim();
  return crypto.createHash("sha256").update(norm).digest("hex");
}

function sanitizeFtsQuery(raw: string): string {
  const tokens = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return "";
  return tokens.map((t) => `${t}*`).join(" OR ");
}

export function assessSourceCredibility(sourceUrl: string, provenance: string): number {
  const lowerUrl = sourceUrl.toLowerCase();
  const lowerProv = provenance.toLowerCase();
  if (/w3\.org|developer\.mozilla\.org|web\.dev|developer\.android\.com/.test(lowerUrl)) return 0.96;
  if (/threejs\.org|khronos\.org|ffmpeg\.org|postcss\.org/.test(lowerUrl)) return 0.92;
  if (lowerProv.includes("verified-browser-audit") || lowerProv.includes("production-incident")) return 0.9;
  if (lowerProv.includes("human-review")) return 0.85;
  if (lowerUrl.startsWith("https://")) return 0.7;
  return 0.55;
}

const SEED_KNOWLEDGE: Array<Omit<KnowledgeItem, "contentHash" | "createdAt" | "updatedAt">> = [
  {
    id: "univ-wcag-contrast",
    version: 1,
    category: "usability-principle",
    epistemicType: "universal",
    title: "WCAG 2.2 AA Text & UI Contrast",
    content: "Maintain >= 4.5:1 contrast for normal text and >= 3.0:1 for large text (18pt/14pt bold) and interactive UI boundaries across both light and dark themes.",
    tags: ["accessibility", "wcag", "contrast", "usability"],
    sourceUrl: "https://www.w3.org/TR/WCAG22/",
    provenance: "W3C WCAG 2.2 Standard",
    license: "W3C Document License",
    credibilityScore: 0.98,
    confidence: 0.97,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-touch-targets",
    version: 1,
    category: "usability-principle",
    epistemicType: "universal",
    title: "Minimum 44x44px Interactive Tap Targets",
    content: "Interactive buttons, navigation links, color swatches, and hamburger menu controls on mobile viewports must meet at least 44x44 CSS pixels (48dp on Android) with adequate spacing.",
    tags: ["mobile", "touch-target", "accessibility", "usability"],
    sourceUrl: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
    provenance: "W3C WCAG 2.2 & Material Guidelines",
    license: "W3C Document License",
    credibilityScore: 0.97,
    confidence: 0.96,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-reduced-motion",
    version: 1,
    category: "usability-principle",
    epistemicType: "universal",
    title: "Respect prefers-reduced-motion & GPU-Only Animation",
    content: "Gate continuous parallax, scroll-scrubbing, and WebGL motion behind prefers-reduced-motion media queries and animate only compositor properties (transform, opacity).",
    tags: ["motion", "accessibility", "performance", "gpu"],
    sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion",
    provenance: "MDN Web Docs",
    license: "CC-BY-SA 2.5",
    credibilityScore: 0.96,
    confidence: 0.95,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-header-zindex-pointer",
    version: 1,
    category: "usability-principle",
    epistemicType: "universal",
    title: "Persistent Header Layering Over Full-Bleed Media",
    content: "When layering fixed headers above full-bleed <video> or <canvas> stages, keep header z-index above media layers and set pointer-events: none on passive background media so navigation clicks never get intercepted.",
    tags: ["z-index", "header", "video", "webgl", "pointer-events"],
    sourceUrl: "internal://postmortem/hero-glamour-x",
    provenance: "verified-browser-audit: Hero Glamour X Review",
    license: "MIT",
    credibilityScore: 0.94,
    confidence: 0.94,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-webgl-lifecycle",
    version: 1,
    category: "pattern",
    epistemicType: "universal",
    title: "WebGL Context Loss, DPR Clamping & Cleanup",
    content: "Clamp devicePixelRatio to Math.min(window.devicePixelRatio, 2), handle webglcontextlost/webglcontextrestored events, cancel requestAnimationFrame loops, and dispose geometries/materials/textures on unmount.",
    tags: ["webgl", "threejs", "performance", "memory-leak"],
    sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices",
    provenance: "MDN WebGL Best Practices",
    license: "CC-BY-SA 2.5",
    credibilityScore: 0.95,
    confidence: 0.94,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "inc-yuv444p-mobile",
    version: 1,
    category: "incident",
    epistemicType: "universal",
    title: "FFmpeg xfade yuv444p Breaks Mobile Playback",
    content: "FFmpeg xfade filter outputs yuv444p by default, which corrupts or fails to decode on many mobile browsers. Always terminate filter_complex with format=yuv420p and encode H.264 Main with -movflags +faststart and tight GOP (-g 24).",
    tags: ["ffmpeg", "video", "yuv420p", "mobile", "incident"],
    sourceUrl: "https://ffmpeg.org/ffmpeg-filters.html#xfade",
    provenance: "production-incident: Hero Glamour X Video Pipeline",
    license: "MIT",
    credibilityScore: 0.96,
    confidence: 0.96,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "inc-multi-ratio-keyframes",
    version: 1,
    category: "incident",
    epistemicType: "universal",
    title: "Keyframe-First Multi-Ratio Video Planning (16:9 + 9:16)",
    content: "Plan desktop (16:9) and mobile (9:16) aspect ratios from shot 1. Generate and QA still keyframes with real product references, expand stills to both ratios before animating, and serve orientation-matched sources or portrait-safe framing.",
    tags: ["video", "aspect-ratio", "mobile", "keyframes", "incident"],
    sourceUrl: "internal://postmortem/hero-glamour-x-video",
    provenance: "production-incident: Hero Glamour X Mobile Outpaint Gap",
    license: "MIT",
    credibilityScore: 0.95,
    confidence: 0.95,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "pref-contextual-direction",
    version: 1,
    category: "visual-preference",
    epistemicType: "contextual",
    title: "Evaluate Aesthetics Against Creative Direction, Not Rigid Bans",
    content: "Distinguish visual complexity from quality and animation quantity from choreography. Bold gradients, expressive display typography, or dark obsidian palettes are valid when aligned with the brand creative direction and usability contrast rules.",
    tags: ["art-direction", "choreography", "aesthetics", "branding"],
    sourceUrl: "internal://design-intelligence/principles",
    provenance: "Principal Design Intelligence Framework",
    license: "MIT",
    credibilityScore: 0.92,
    confidence: 0.91,
    validationStatus: "trusted",
    projectId: null,
  },
];

export class KnowledgeStore {
  private db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolved =
      dbPath ??
      process.env.UIUX_KB_PATH ??
      path.resolve(process.cwd(), "data", "uiux-knowledge.sqlite");

    if (resolved !== ":memory:") {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }

    this.db = new DatabaseSync(resolved);
    this.initSchema();
    this.seedDefaults();
  }

  private initSchema() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS knowledge_items (
        id TEXT PRIMARY KEY,
        version INTEGER NOT NULL DEFAULT 1,
        category TEXT NOT NULL,
        epistemic_type TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        tags_json TEXT NOT NULL,
        source_url TEXT NOT NULL,
        provenance TEXT NOT NULL,
        license TEXT NOT NULL,
        credibility_score REAL NOT NULL,
        confidence REAL NOT NULL,
        validation_status TEXT NOT NULL,
        project_id TEXT,
        content_hash TEXT NOT NULL,
        embedding_blob BLOB NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
        id UNINDEXED,
        title,
        content,
        tags
      );

      CREATE TABLE IF NOT EXISTS project_profiles (
        project_id TEXT PRIMARY KEY,
        brand_name TEXT NOT NULL,
        creative_direction TEXT NOT NULL,
        audience TEXT NOT NULL,
        accessibility_constraints_json TEXT NOT NULL,
        performance_budgets_json TEXT NOT NULL,
        client_decisions_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS evolution_proposals (
        id TEXT PRIMARY KEY,
        item_id TEXT NOT NULL,
        action TEXT NOT NULL,
        outcome_type TEXT NOT NULL,
        proposed_json TEXT NOT NULL,
        evidence_json TEXT NOT NULL,
        conflict_ids_json TEXT NOT NULL,
        status TEXT NOT NULL,
        reviewer TEXT,
        created_at TEXT NOT NULL,
        reviewed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS knowledge_snapshots (
        snapshot_version INTEGER PRIMARY KEY AUTOINCREMENT,
        reason TEXT NOT NULL,
        snapshot_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        actor TEXT NOT NULL,
        project_id TEXT,
        detail_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  private seedDefaults() {
    const countRow = this.db.prepare("SELECT COUNT(*) as cnt FROM knowledge_items").get() as { cnt: number };
    if (countRow.cnt > 0) return;

    const now = new Date().toISOString();
    for (const item of SEED_KNOWLEDGE) {
      this.upsertKnowledgeItem({
        ...item,
        contentHash: normalizeHash(item.title, item.content),
        createdAt: now,
        updatedAt: now,
      });
    }
    this.createSnapshot("Initial trusted seed knowledge v1");
    this.logAudit("seed_initialized", "system", null, { seededCount: SEED_KNOWLEDGE.length });
  }

  public logAudit(eventType: string, actor: string, projectId: string | null, detail: Record<string, unknown>) {
    const { sanitized } = redactSecrets(JSON.stringify(detail));
    this.db
      .prepare("INSERT INTO audit_logs (event_type, actor, project_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(eventType, actor, projectId, sanitized, new Date().toISOString());
  }

  public getAuditLogs(limit = 50): Array<{ id: number; eventType: string; actor: string; projectId: string | null; detail: unknown; createdAt: string }> {
    const rows = this.db
      .prepare("SELECT id, event_type, actor, project_id, detail_json, created_at FROM audit_logs ORDER BY id DESC LIMIT ?")
      .all(limit) as Array<{ id: number; event_type: string; actor: string | null; project_id: string | null; detail_json: string; created_at: string }>;
    return rows.map((r) => ({
      id: r.id,
      eventType: r.event_type,
      actor: r.actor || "system",
      projectId: r.project_id,
      detail: JSON.parse(r.detail_json),
      createdAt: r.created_at,
    }));
  }

  public upsertKnowledgeItem(item: KnowledgeItem) {
    const cleanTitle = redactSecrets(item.title).sanitized;
    const cleanContent = redactSecrets(item.content).sanitized;
    const emb = computeLocalEmbedding(`${cleanTitle} ${cleanContent} ${item.tags.join(" ")}`);
    const embBuf = Buffer.from(emb.buffer, emb.byteOffset, emb.byteLength);

    this.db
      .prepare(`
        INSERT INTO knowledge_items (
          id, version, category, epistemic_type, title, content, tags_json,
          source_url, provenance, license, credibility_score, confidence,
          validation_status, project_id, content_hash, embedding_blob, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          version=excluded.version,
          category=excluded.category,
          epistemic_type=excluded.epistemic_type,
          title=excluded.title,
          content=excluded.content,
          tags_json=excluded.tags_json,
          source_url=excluded.source_url,
          provenance=excluded.provenance,
          license=excluded.license,
          credibility_score=excluded.credibility_score,
          confidence=excluded.confidence,
          validation_status=excluded.validation_status,
          project_id=excluded.project_id,
          content_hash=excluded.content_hash,
          embedding_blob=excluded.embedding_blob,
          updated_at=excluded.updated_at
      `)
      .run(
        item.id,
        item.version,
        item.category,
        item.epistemicType,
        cleanTitle,
        cleanContent,
        JSON.stringify(item.tags),
        item.sourceUrl,
        item.provenance,
        item.license,
        item.credibilityScore,
        item.confidence,
        item.validationStatus,
        item.projectId,
        item.contentHash,
        embBuf,
        item.createdAt,
        item.updatedAt
      );

    this.db.prepare("DELETE FROM knowledge_fts WHERE id = ?").run(item.id);
    this.db
      .prepare("INSERT INTO knowledge_fts (id, title, content, tags) VALUES (?, ?, ?, ?)")
      .run(item.id, cleanTitle, cleanContent, item.tags.join(" "));
  }

  private rowToItem(row: Record<string, unknown>): KnowledgeItem {
    return {
      id: String(row.id),
      version: Number(row.version),
      category: row.category as KnowledgeCategory,
      epistemicType: row.epistemic_type as EpistemicType,
      title: String(row.title),
      content: String(row.content),
      tags: JSON.parse(String(row.tags_json)),
      sourceUrl: String(row.source_url),
      provenance: String(row.provenance),
      license: String(row.license),
      credibilityScore: Number(row.credibility_score),
      confidence: Number(row.confidence),
      validationStatus: row.validation_status as ValidationStatus,
      projectId: row.project_id ? String(row.project_id) : null,
      contentHash: String(row.content_hash),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  /**
   * Hybrid Semantic + FTS5 Keyword Retrieval with Metadata Filtering & Strict Project Isolation.
   */
  public retrieveHybrid(params: {
    query: string;
    topK?: number;
    category?: KnowledgeCategory;
    epistemicType?: EpistemicType;
    projectId?: string | null;
    includeStatuses?: ValidationStatus[];
    minConfidence?: number;
  }): RetrievalHit[] {
    const topK = Math.max(1, Math.min(25, params.topK ?? 6));
    const statuses = params.includeStatuses ?? ["trusted", "validated"];
    const minConf = params.minConfidence ?? 0;

    // Build strict project memory isolation SQL filter:
    // Only global items (project_id IS NULL) OR matching project_id are visible.
    const whereClauses: string[] = [
      `validation_status IN (${statuses.map(() => "?").join(",")})`,
      `confidence >= ?`,
    ];
    const bindValues: Array<string | number> = [...statuses, minConf];

    if (params.projectId) {
      whereClauses.push("(project_id IS NULL OR project_id = ?)");
      bindValues.push(params.projectId);
    } else {
      whereClauses.push("project_id IS NULL");
    }

    if (params.category) {
      whereClauses.push("category = ?");
      bindValues.push(params.category);
    }
    if (params.epistemicType) {
      whereClauses.push("epistemic_type = ?");
      bindValues.push(params.epistemicType);
    }

    const candidates = this.db
      .prepare(`SELECT * FROM knowledge_items WHERE ${whereClauses.join(" AND ")}`)
      .all(...bindValues) as Array<Record<string, unknown>>;

    if (candidates.length === 0) return [];

    // 1. FTS5 BM25 keyword ranks
    const ftsRankMap = new Map<string, number>();
    const ftsQuery = sanitizeFtsQuery(params.query);
    if (ftsQuery) {
      const ftsRows = this.db
        .prepare("SELECT id, bm25(knowledge_fts) as bm FROM knowledge_fts WHERE knowledge_fts MATCH ? ORDER BY bm ASC LIMIT 50")
        .all(ftsQuery) as Array<{ id: string; bm: number }>;
      ftsRows.forEach((r, idx) => ftsRankMap.set(r.id, idx + 1));
    }

    // 2. Semantic cosine similarity
    const queryEmb = computeLocalEmbedding(params.query);
    const semanticScored = candidates.map((row) => {
      const rawBuf = row.embedding_blob as Uint8Array;
      const itemEmb = new Float32Array(
        rawBuf.buffer,
        rawBuf.byteOffset,
        rawBuf.byteLength / Float32Array.BYTES_PER_ELEMENT
      );
      return {
        row,
        item: this.rowToItem(row),
        semantic: cosineSimilarity(queryEmb, itemEmb),
      };
    });

    const semanticSorted = [...semanticScored].sort((a, b) => b.semantic - a.semantic);
    const semanticRankMap = new Map<string, number>();
    semanticSorted.forEach((entry, idx) => semanticRankMap.set(entry.item.id, idx + 1));

    // 3. Reciprocal Rank Fusion (RRF) + credibility/confidence weighting
    const k = 60;
    const fused: RetrievalHit[] = semanticScored.map(({ item, semantic }) => {
      const kwRank = ftsRankMap.get(item.id) ?? null;
      const semRank = semanticRankMap.get(item.id) ?? 999;
      const rrf = (kwRank ? 1.25 / (k + kwRank) : 0) + 1.0 / (k + semRank);
      const authorityBoost = 0.8 + 0.2 * (item.credibilityScore * item.confidence);
      const projectBoost = params.projectId && item.projectId === params.projectId ? 1.15 : 1.0;
      const score = Number((rrf * authorityBoost * projectBoost + Math.max(0, semantic) * 0.05).toFixed(6));

      return {
        item,
        score,
        keywordRank: kwRank,
        semanticScore: Number(semantic.toFixed(4)),
        matchReason: kwRank
          ? `Hybrid match (FTS5 rank #${kwRank}, semantic ${semantic.toFixed(3)})`
          : `Semantic match (cosine ${semantic.toFixed(3)})`,
      };
    });

    return fused.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  public upsertProjectProfile(profile: Omit<ProjectContextProfile, "updatedAt">): ProjectContextProfile {
    const updatedAt = new Date().toISOString();
    const cleanProfile: ProjectContextProfile = {
      ...profile,
      creativeDirection: redactSecrets(profile.creativeDirection).sanitized,
      audience: redactSecrets(profile.audience).sanitized,
      accessibilityConstraints: profile.accessibilityConstraints.map((s) => redactSecrets(s).sanitized),
      clientDecisions: profile.clientDecisions.map((s) => redactSecrets(s).sanitized),
      updatedAt,
    };

    this.db
      .prepare(`
        INSERT INTO project_profiles (
          project_id, brand_name, creative_direction, audience,
          accessibility_constraints_json, performance_budgets_json, client_decisions_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(project_id) DO UPDATE SET
          brand_name=excluded.brand_name,
          creative_direction=excluded.creative_direction,
          audience=excluded.audience,
          accessibility_constraints_json=excluded.accessibility_constraints_json,
          performance_budgets_json=excluded.performance_budgets_json,
          client_decisions_json=excluded.client_decisions_json,
          updated_at=excluded.updated_at
      `)
      .run(
        cleanProfile.projectId,
        cleanProfile.brandName,
        cleanProfile.creativeDirection,
        cleanProfile.audience,
        JSON.stringify(cleanProfile.accessibilityConstraints),
        JSON.stringify(cleanProfile.performanceBudgets),
        JSON.stringify(cleanProfile.clientDecisions),
        updatedAt
      );

    this.logAudit("project_profile_saved", "user", cleanProfile.projectId, { brandName: cleanProfile.brandName });
    return cleanProfile;
  }

  public getProjectProfile(projectId: string): ProjectContextProfile | null {
    const row = this.db
      .prepare("SELECT * FROM project_profiles WHERE project_id = ?")
      .get(projectId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      projectId: String(row.project_id),
      brandName: String(row.brand_name),
      creativeDirection: String(row.creative_direction),
      audience: String(row.audience),
      accessibilityConstraints: JSON.parse(String(row.accessibility_constraints_json)),
      performanceBudgets: JSON.parse(String(row.performance_budgets_json)),
      clientDecisions: JSON.parse(String(row.client_decisions_json)),
      updatedAt: String(row.updated_at),
    };
  }

  public findDuplicateByHashOrSimilarity(title: string, content: string, projectId: string | null): {
    exactDuplicateId: string | null;
    nearDuplicates: Array<{ id: string; title: string; similarity: number }>;
  } {
    const hash = normalizeHash(title, content);
    const exact = this.db
      .prepare("SELECT id FROM knowledge_items WHERE content_hash = ? AND (project_id IS NULL OR project_id = ?) LIMIT 1")
      .get(hash, projectId ?? "") as { id: string } | undefined;

    const hits = this.retrieveHybrid({
      query: `${title} ${content}`,
      topK: 5,
      projectId,
      includeStatuses: ["candidate", "validated", "trusted"],
    });

    const nearDuplicates = hits
      .filter((h) => h.semanticScore >= 0.82)
      .map((h) => ({ id: h.item.id, title: h.item.title, similarity: h.semanticScore }));

    return {
      exactDuplicateId: exact?.id ?? null,
      nearDuplicates,
    };
  }

  public detectConflicts(title: string, content: string, category: KnowledgeCategory, projectId: string | null): string[] {
    const hits = this.retrieveHybrid({
      query: `${title} ${content}`,
      topK: 6,
      category,
      projectId,
      includeStatuses: ["trusted", "validated"],
    });

    const newLower = content.toLowerCase();
    const newNeg = /\b(never|avoid|do not|no |forbid|prohibit)\b/.test(newLower);
    const conflicts: string[] = [];

    for (const hit of hits) {
      if (hit.semanticScore < 0.35 && !hit.keywordRank) continue;
      const oldLower = hit.item.content.toLowerCase();
      const oldNeg = /\b(never|avoid|do not|no |forbid|prohibit)\b/.test(oldLower);
      if (newNeg !== oldNeg) {
        conflicts.push(hit.item.id);
      }
    }
    return conflicts;
  }

  public createSnapshot(reason: string): number {
    const rows = this.db.prepare("SELECT * FROM knowledge_items ORDER BY id ASC").all() as Array<Record<string, unknown>>;
    const items = rows.map((r) => this.rowToItem(r));
    const safePayload = redactSecrets(JSON.stringify(items)).sanitized;
    const res = this.db
      .prepare("INSERT INTO knowledge_snapshots (reason, snapshot_json, created_at) VALUES (?, ?, ?)")
      .run(reason, safePayload, new Date().toISOString());
    return Number(res.lastInsertRowid);
  }

  public rollbackToSnapshot(snapshotVersion: number, actor = "human-reviewer"): { restoredCount: number; snapshotVersion: number } {
    const row = this.db
      .prepare("SELECT snapshot_json FROM knowledge_snapshots WHERE snapshot_version = ?")
      .get(snapshotVersion) as { snapshot_json: string } | undefined;

    if (!row) {
      throw new Error(`Snapshot version ${snapshotVersion} not found.`);
    }

    const items = JSON.parse(row.snapshot_json) as KnowledgeItem[];
    this.db.exec("DELETE FROM knowledge_items; DELETE FROM knowledge_fts;");
    for (const item of items) {
      this.upsertKnowledgeItem(item);
    }
    this.logAudit("knowledge_rollback", actor, null, { snapshotVersion, restoredCount: items.length });
    return { restoredCount: items.length, snapshotVersion };
  }

  public exportKnowledge(projectId?: string | null): {
    exportedAt: string;
    redactedSecretsCount: number;
    items: KnowledgeItem[];
  } {
    const rows = projectId
      ? (this.db.prepare("SELECT * FROM knowledge_items WHERE project_id IS NULL OR project_id = ?").all(projectId) as Array<Record<string, unknown>>)
      : (this.db.prepare("SELECT * FROM knowledge_items WHERE project_id IS NULL").all() as Array<Record<string, unknown>>);

    const items = rows.map((r) => this.rowToItem(r));
    const { sanitized, redactedCount } = redactSecrets(JSON.stringify(items));
    return {
      exportedAt: new Date().toISOString(),
      redactedSecretsCount: redactedCount,
      items: JSON.parse(sanitized) as KnowledgeItem[],
    };
  }

  public getRawDb(): DatabaseSync {
    return this.db;
  }

  public close() {
    this.db.close();
  }
}
