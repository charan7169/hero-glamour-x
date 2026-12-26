import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { redactDeep, redactSecrets } from "../security/guard.js";
import {
  computeLexicalSemanticEmbedding,
  generateEmbedding,
  getActiveEmbeddingConfig,
  chunkDocument,
} from "./embeddings.js";
import { classifyDomainIntent, computeDomainRelevance } from "./domainClassifier.js";
import { searchMotionRecipes } from "../patterns/v4Recipes.js";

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
  embeddingModel?: string;
  embeddingDim?: number;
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

export function computeScopedId(id: string, projectId: string | null): string {
  const scope = projectId ? `proj:${projectId}` : "global";
  return `${scope}::${id}`;
}

export function computeScopeKey(projectId: string | null): string {
  return projectId ? `proj:${projectId}` : "__global__";
}

export function computeLocalEmbedding(text: string): Float32Array {
  return computeLexicalSemanticEmbedding(text, 128);
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

function normalizeHash(title: string, content: string): string {
  const norm = `${title} ${content}`.toLowerCase().replace(/\s+/g, " ").trim();
  return crypto.createHash("sha256").update(norm).digest("hex");
}

const FTS_STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "are", "was", "were",
  "not", "but", "can", "will", "how", "what", "when", "where", "why", "who",
  "into", "about", "your", "our", "their", "have", "has", "had", "been", "being",
  "all", "any", "some", "more", "most", "other", "such", "only", "own", "same",
  "than", "too", "very", "just", "over", "under", "between", "after", "before",
  "use", "using", "used", "make", "like", "also", "then", "them", "they", "you",
]);

function sanitizeFtsQuery(raw: string): string {
  const tokens = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !FTS_STOP_WORDS.has(t));
  if (tokens.length === 0) return "";
  return tokens.map((t) => `${t}*`).join(" OR ");
}

export function assessSourceCredibility(sourceUrl: string, provenance: string): number {
  const lowerUrl = sourceUrl.toLowerCase();
  const lowerProv = provenance.toLowerCase();
  if (/w3\.org|developer\.mozilla\.org|web\.dev|developer\.android\.com/.test(lowerUrl)) return 0.96;
  if (/threejs\.org|khronos\.org|ffmpeg\.org|postcss\.org|gsap\.com/.test(lowerUrl)) return 0.92;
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
  {
    id: "univ-mobile-tap-targets",
    version: 1,
    category: "usability-principle",
    epistemicType: "universal",
    title: "Minimum 44x44px Touch Targets & Sticky Header Scroll Margin",
    content: "Interactive controls on mobile viewports should meet >= 44x44px touch targets with clear spacing. Always add scroll-margin-top equal to or greater than sticky/fixed header height so anchor navigation never hides section headings.",
    tags: ["mobile", "touch-target", "navigation", "scroll-margin-top", "accessibility"],
    sourceUrl: "https://www.w3.org/TR/WCAG22/",
    provenance: "W3C WCAG 2.2 Target Size Guidance",
    license: "W3C Document License",
    credibilityScore: 0.97,
    confidence: 0.96,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-editorial-typography",
    version: 1,
    category: "usability-principle",
    epistemicType: "universal",
    title: "Fluid Editorial Typography & Readable Measure",
    content: "Use CSS clamp() for fluid display type scaling across mobile and ultrawide screens, keep body copy between 45ch and 75ch line length, set body line-height >= 1.5, and pair font-variant-numeric: tabular-nums on pricing or telemetry counters.",
    tags: ["typography", "clamp", "readability", "editorial", "tabular-nums"],
    sourceUrl: "https://web.dev/learn/design/typography",
    provenance: "web.dev Responsive Typography Guide",
    license: "CC-BY-4.0",
    credibilityScore: 0.95,
    confidence: 0.94,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-reduced-motion-gpu",
    version: 1,
    category: "pattern",
    epistemicType: "universal",
    title: "Compositor-Only Animation & Reduced Motion Compliance",
    content: "Animate GPU-composited properties (transform, opacity) rather than layout-thrashing properties (top, left, width, height). Respect @media (prefers-reduced-motion: reduce) by disabling parallax, infinite pulses, and auto-scroll transitions.",
    tags: ["motion", "animation", "prefers-reduced-motion", "performance", "gpu"],
    sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion",
    provenance: "MDN Web Docs — prefers-reduced-motion",
    license: "CC-BY-SA-2.5",
    credibilityScore: 0.97,
    confidence: 0.96,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "univ-webgl-lifecycle",
    version: 1,
    category: "pattern",
    epistemicType: "universal",
    title: "WebGL Context Recovery & Resource Disposal",
    content: "Always listen for webglcontextlost (calling event.preventDefault()) and webglcontextrestored, cancel requestAnimationFrame loops on unmount, and call .dispose() on Three.js geometries, materials, textures, and renderers to prevent GPU memory leaks.",
    tags: ["webgl", "threejs", "memory", "context-recovery", "performance"],
    sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices",
    provenance: "MDN WebGL Best Practices",
    license: "CC-BY-SA-2.5",
    credibilityScore: 0.96,
    confidence: 0.95,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "domain-voice-artist-ux",
    version: 1,
    category: "pattern",
    epistemicType: "contextual",
    title: "Voice Artist & Audio Portfolio UX Pattern",
    content: "Never autoplay audio on page load. Place an accessible, keyboard-operable reel player with play/pause, scrubbing, volume control, and concise transcripts/tags (commercial, narration, documentary) so casting directors can audition in seconds.",
    tags: ["voice-artist", "audio", "portfolio", "accessibility", "media"],
    sourceUrl: "https://www.w3.org/WAI/media/av/",
    provenance: "W3C WAI Accessible Media Guidance",
    license: "W3C Document License",
    credibilityScore: 0.94,
    confidence: 0.92,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "domain-gym-fitness-ux",
    version: 1,
    category: "pattern",
    epistemicType: "contextual",
    title: "Gym & Athletic Performance Website UX Pattern",
    content: "Prioritize high-contrast hierarchy, scannable class schedules, coach credentials, transparent pricing using tabular numerals, and a clear mobile-first booking CTA above the fold. Keep kinetic motion sharp and restrained so schedules remain legible.",
    tags: ["gym", "fitness", "booking", "pricing", "contrast"],
    sourceUrl: "internal://domain-patterns/gym-fitness",
    provenance: "Principal Design Intelligence Framework",
    license: "MIT",
    credibilityScore: 0.88,
    confidence: 0.86,
    validationStatus: "validated",
    projectId: null,
  },
  {
    id: "domain-motorcycle-scroll-ux",
    version: 1,
    category: "pattern",
    epistemicType: "contextual",
    title: "Automotive & Motorcycle Scroll-Film Showcase Pattern",
    content: "Keep the header above fixed video layers with pointer-events: none on the video wrapper. Synchronize a single canonical stop counter, support smooth scroll-paused checkpoints, and verify explicit landscape 16:9 and portrait 9:16 mobile framing with readable booking forms.",
    tags: ["motorcycle", "automotive", "scroll-video", "hero", "booking"],
    sourceUrl: "internal://postmortem/hero-glamour-x-scroll",
    provenance: "production-incident: Hero Glamour X Scroll & Header Z-Index Fix",
    license: "MIT",
    credibilityScore: 0.93,
    confidence: 0.92,
    validationStatus: "trusted",
    projectId: null,
  },
  {
    id: "domain-ecommerce-product-ux",
    version: 1,
    category: "pattern",
    epistemicType: "contextual",
    title: "Physical Product & Variant Selector UX Pattern",
    content: "Show unmistakable selected states on color/finish swatches with accessible aria-pressed labels, update price and availability immediately on selection, avoid hidden fees, and preserve a sticky purchase/booking CTA on mobile without covering content.",
    tags: ["ecommerce", "product", "swatches", "variant", "pricing"],
    sourceUrl: "internal://domain-patterns/physical-product",
    provenance: "Principal Design Intelligence Framework",
    license: "MIT",
    credibilityScore: 0.89,
    confidence: 0.88,
    validationStatus: "validated",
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
    this.runMigrations();
    this.seedDefaults();
  }

  public withTransaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      this.db.exec("COMMIT");
      return result;
    } catch (err) {
      try {
        this.db.exec("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  private runMigrations() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );
    `);

    const applied = new Set(
      (this.db.prepare("SELECT version FROM schema_migrations").all() as Array<{ version: number }>).map((r) => r.version)
    );

    if (!applied.has(1)) {
      this.withTransaction(() => {
        this.db.exec(`
          CREATE TABLE IF NOT EXISTS knowledge_items (
            scoped_id TEXT PRIMARY KEY,
            id TEXT NOT NULL,
            scope_key TEXT NOT NULL,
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
            embedding_model TEXT NOT NULL DEFAULT 'lexical-semantic-v2.1-128d',
            embedding_dim INTEGER NOT NULL DEFAULT 128,
            embedding_blob BLOB NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE(id, scope_key)
          );

          CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
            scoped_id UNINDEXED,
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
            project_id TEXT,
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

        // Handle legacy v2.0 databases where knowledge_items existed without scoped_id
        const cols = (this.db.prepare("PRAGMA table_info(knowledge_items)").all() as Array<{ name: string }>).map((c) => c.name);
        if (!cols.includes("scoped_id")) {
          this.db.exec(`
            ALTER TABLE knowledge_items RENAME TO knowledge_items_v1;
            CREATE TABLE knowledge_items (
              scoped_id TEXT PRIMARY KEY,
              id TEXT NOT NULL,
              scope_key TEXT NOT NULL,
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
              embedding_model TEXT NOT NULL DEFAULT 'lexical-semantic-v2.1-128d',
              embedding_dim INTEGER NOT NULL DEFAULT 128,
              embedding_blob BLOB NOT NULL,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              UNIQUE(id, scope_key)
            );
            INSERT INTO knowledge_items
            SELECT
              CASE WHEN project_id IS NULL THEN 'global::' || id ELSE 'proj:' || project_id || '::' || id END,
              id,
              CASE WHEN project_id IS NULL THEN '__global__' ELSE 'proj:' || project_id END,
              version, category, epistemic_type, title, content, tags_json, source_url, provenance, license,
              credibility_score, confidence, validation_status, project_id, content_hash,
              'lexical-semantic-v2.1-128d', 128, embedding_blob, created_at, updated_at
            FROM knowledge_items_v1;
            DROP TABLE knowledge_items_v1;
            DROP TABLE IF EXISTS knowledge_fts;
            CREATE VIRTUAL TABLE knowledge_fts USING fts5(scoped_id UNINDEXED, id UNINDEXED, title, content, tags);
            INSERT INTO knowledge_fts (scoped_id, id, title, content, tags)
            SELECT scoped_id, id, title, content, tags_json FROM knowledge_items;
          `);
        }

        this.db
          .prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)")
          .run(1, "v2.1-scoped-knowledge-and-embeddings", new Date().toISOString());
      });
    }
  }

  private seedDefaults() {
    const countRow = this.db.prepare("SELECT COUNT(*) as cnt FROM knowledge_items").get() as { cnt: number };
    if (countRow.cnt > 0) return;

    const now = new Date().toISOString();
    this.withTransaction(() => {
      for (const item of SEED_KNOWLEDGE) {
        this.upsertKnowledgeItemRaw({
          ...item,
          contentHash: normalizeHash(item.title, item.content),
          createdAt: now,
          updatedAt: now,
        });
      }
      this.createSnapshotRaw("Initial trusted seed knowledge v2.1");
      this.logAudit("seed_initialized", "system", null, { seededCount: SEED_KNOWLEDGE.length });
    });
  }

  public authorizeProjectAccess(requestedProjectId: string | null | undefined, callerProjectId?: string | null): void {
    if (callerProjectId && requestedProjectId && requestedProjectId !== callerProjectId) {
      throw new Error(`Unauthorized cross-project access: caller "${callerProjectId}" cannot access "${requestedProjectId}".`);
    }
  }

  public logAudit(eventType: string, actor: string, projectId: string | null, detail: Record<string, unknown>) {
    const redacted = redactDeep(detail).value;
    this.db
      .prepare("INSERT INTO audit_logs (event_type, actor, project_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(eventType, redactSecrets(actor).sanitized, projectId, JSON.stringify(redacted), new Date().toISOString());
  }

  public getAuditLogs(limit = 50, projectId?: string | null) {
    const rows = projectId
      ? (this.db
          .prepare("SELECT id, event_type, actor, project_id, detail_json, created_at FROM audit_logs WHERE project_id IS NULL OR project_id = ? ORDER BY id DESC LIMIT ?")
          .all(projectId, limit) as Array<Record<string, unknown>>)
      : (this.db
          .prepare("SELECT id, event_type, actor, project_id, detail_json, created_at FROM audit_logs ORDER BY id DESC LIMIT ?")
          .all(limit) as Array<Record<string, unknown>>);

    return rows.map((r) => ({
      id: Number(r.id),
      eventType: String(r.event_type),
      actor: String(r.actor || "system"),
      projectId: r.project_id ? String(r.project_id) : null,
      detail: JSON.parse(String(r.detail_json)),
      createdAt: String(r.created_at),
    }));
  }

  private upsertKnowledgeItemRaw(item: KnowledgeItem, precomputedVec?: { vector: Float32Array; modelId: string; dimensions: number }) {
    const clean = redactDeep(item).value;
    const scopedId = computeScopedId(clean.id, clean.projectId);
    const scopeKey = computeScopeKey(clean.projectId);
    const emb = precomputedVec?.vector ?? computeLocalEmbedding(`${clean.title} ${clean.content} ${clean.tags.join(" ")}`);
    const modelId = precomputedVec?.modelId ?? clean.embeddingModel ?? "lexical-semantic-v2.1-128d";
    const dim = precomputedVec?.dimensions ?? clean.embeddingDim ?? emb.length;
    const embBuf = Buffer.from(emb.buffer, emb.byteOffset, emb.byteLength);

    this.db
      .prepare(`
        INSERT INTO knowledge_items (
          scoped_id, id, scope_key, version, category, epistemic_type, title, content, tags_json,
          source_url, provenance, license, credibility_score, confidence,
          validation_status, project_id, content_hash, embedding_model, embedding_dim, embedding_blob, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(scoped_id) DO UPDATE SET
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
          content_hash=excluded.content_hash,
          embedding_model=excluded.embedding_model,
          embedding_dim=excluded.embedding_dim,
          embedding_blob=excluded.embedding_blob,
          updated_at=excluded.updated_at
      `)
      .run(
        scopedId,
        clean.id,
        scopeKey,
        clean.version,
        clean.category,
        clean.epistemicType,
        clean.title,
        clean.content,
        JSON.stringify(clean.tags),
        clean.sourceUrl,
        clean.provenance,
        clean.license,
        clean.credibilityScore,
        clean.confidence,
        clean.validationStatus,
        clean.projectId,
        clean.contentHash,
        modelId,
        dim,
        embBuf,
        clean.createdAt,
        clean.updatedAt
      );

    this.db.prepare("DELETE FROM knowledge_fts WHERE scoped_id = ?").run(scopedId);
    this.db
      .prepare("INSERT INTO knowledge_fts (scoped_id, id, title, content, tags) VALUES (?, ?, ?, ?, ?)")
      .run(scopedId, clean.id, clean.title, clean.content, clean.tags.join(" "));
  }

  public upsertKnowledgeItem(item: KnowledgeItem) {
    this.withTransaction(() => {
      this.upsertKnowledgeItemRaw(item);
    });
  }

  public upsertWithEmbedding(item: KnowledgeItem, vector: Float32Array, modelId: string) {
    this.withTransaction(() => {
      this.upsertKnowledgeItemRaw(
        { ...item, embeddingModel: modelId, embeddingDim: vector.length },
        { vector, modelId, dimensions: vector.length }
      );
    });
  }

  public getEmbeddingStatus() {
    const config = getActiveEmbeddingConfig();
    const rows = this.db
      .prepare("SELECT embedding_model, embedding_dim, COUNT(*) as cnt FROM knowledge_items GROUP BY embedding_model, embedding_dim")
      .all() as Array<{ embedding_model: string; embedding_dim: number; cnt: number }>;
    return {
      activeConfig: config,
      storedModels: rows.map((r) => ({
        modelId: r.embedding_model,
        dimensions: r.embedding_dim,
        itemCount: r.cnt,
      })),
    };
  }

  public async reindexEmbeddings(customEmbedder?: (text: string) => Promise<{ vector: Float32Array; modelId: string; dimensions: number }>) {
    const rows = this.db.prepare("SELECT * FROM knowledge_items").all() as Array<Record<string, unknown>>;
    const items = rows.map((r) => this.rowToItem(r));
    const results: Array<{ vector: Float32Array; modelId: string; dimensions: number }> = [];
    for (const item of items) {
      const text = `${item.title} ${item.content} ${item.tags.join(" ")}`;
      const emb = customEmbedder ? await customEmbedder(text) : await generateEmbedding(text);
      results.push(emb);
    }
    this.withTransaction(() => {
      items.forEach((item, idx) => {
        const emb = results[idx];
        this.upsertKnowledgeItemRaw({ ...item, embeddingModel: emb.modelId, embeddingDim: emb.dimensions }, emb);
      });
      this.logAudit("embeddings_reindexed", "system", null, {
        count: items.length,
        modelId: results[0]?.modelId ?? "none",
        dimensions: results[0]?.dimensions ?? 0,
      });
    });
    return { reindexedCount: items.length, modelId: results[0]?.modelId ?? "none", dimensions: results[0]?.dimensions ?? 0 };
  }

  public async ingestChunkedDocument(params: {
    baseId: string;
    category: KnowledgeCategory;
    epistemicType: EpistemicType;
    title: string;
    documentText: string;
    tags: string[];
    sourceUrl: string;
    provenance: string;
    license: string;
    validationStatus?: ValidationStatus;
    projectId?: string | null;
  }) {
    const chunks = chunkDocument(params.documentText, 650, 100);
    const now = new Date().toISOString();
    const credibilityScore = assessSourceCredibility(params.sourceUrl, params.provenance);
    const storedIds: string[] = [];

    const embeddings = await Promise.all(
      chunks.map((c, idx) => generateEmbedding(`${params.title} (part ${idx + 1}): ${c} ${params.tags.join(" ")}`))
    );

    this.withTransaction(() => {
      chunks.forEach((chunk, idx) => {
        const chunkId = chunks.length === 1 ? params.baseId : `${params.baseId}-c${idx + 1}`;
        const emb = embeddings[idx];
        this.upsertKnowledgeItemRaw(
          {
            id: chunkId,
            version: 1,
            category: params.category,
            epistemicType: params.epistemicType,
            title: chunks.length === 1 ? params.title : `${params.title} [Chunk ${idx + 1}/${chunks.length}]`,
            content: chunk,
            tags: params.tags,
            sourceUrl: params.sourceUrl,
            provenance: params.provenance,
            license: params.license,
            credibilityScore,
            confidence: credibilityScore,
            validationStatus: params.validationStatus ?? "validated",
            projectId: params.projectId ?? null,
            contentHash: normalizeHash(params.title, chunk),
            embeddingModel: emb.modelId,
            embeddingDim: emb.dimensions,
            createdAt: now,
            updatedAt: now,
          },
          emb
        );
        storedIds.push(chunkId);
      });
    });

    return { chunkCount: chunks.length, storedIds, embeddingModel: embeddings[0]?.modelId ?? "none" };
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
      embeddingModel: row.embedding_model ? String(row.embedding_model) : undefined,
      embeddingDim: row.embedding_dim ? Number(row.embedding_dim) : undefined,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  private fetchCandidates(params: {
    category?: KnowledgeCategory;
    epistemicType?: EpistemicType;
    projectId?: string | null;
    callerProjectId?: string | null;
    includeStatuses?: ValidationStatus[];
    minConfidence?: number;
  }) {
    this.authorizeProjectAccess(params.projectId, params.callerProjectId);
    const statuses = params.includeStatuses ?? ["trusted", "validated"];
    const minConf = params.minConfidence ?? 0;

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

    return this.db
      .prepare(`SELECT * FROM knowledge_items WHERE ${whereClauses.join(" AND ")}`)
      .all(...bindValues) as Array<Record<string, unknown>>;
  }

  private scoreCandidatesHybrid(
    candidates: Array<Record<string, unknown>>,
    query: string,
    queryEmb: Float32Array,
    queryModelId: string,
    params: { topK?: number; projectId?: string | null; minRelevanceThreshold?: number }
  ): {
    abstained: boolean;
    reason: string | null;
    hits: RetrievalHit[];
    skippedIncompatibleModels: number;
    detectedDomain?: string;
    domainConfidence?: number;
    originalQuery?: string;
    expandedQuery?: string;
  } {
    if (candidates.length === 0) {
      return { abstained: true, reason: "No knowledge items matched metadata filters.", hits: [], skippedIncompatibleModels: 0 };
    }

    const domainSignal = classifyDomainIntent(query);
    const expandedQuery =
      domainSignal.expansionTerms.length > 0
        ? `${query} ${domainSignal.expansionTerms.join(" ")}`
        : query;

    const topK = Math.max(1, Math.min(25, params.topK ?? 6));
    const minRel = params.minRelevanceThreshold ?? 0.14;

    const ftsRankMap = new Map<string, number>();
    const ftsQuery = sanitizeFtsQuery(expandedQuery);
    if (ftsQuery) {
      const ftsRows = this.db
        .prepare("SELECT scoped_id, bm25(knowledge_fts) as bm FROM knowledge_fts WHERE knowledge_fts MATCH ? ORDER BY bm ASC LIMIT 50")
        .all(ftsQuery) as Array<{ scoped_id: string; bm: number }>;
      ftsRows.forEach((r, idx) => ftsRankMap.set(r.scoped_id, idx + 1));
    }

    let skippedIncompatibleModels = 0;
    const semanticScored = candidates.map((row) => {
      const rawBuf = row.embedding_blob as Uint8Array;
      const itemEmb = new Float32Array(
        rawBuf.buffer,
        rawBuf.byteOffset,
        rawBuf.byteLength / Float32Array.BYTES_PER_ELEMENT
      );
      const itemDim = itemEmb.length;
      const compatible = itemDim === queryEmb.length;
      if (!compatible) skippedIncompatibleModels += 1;
      const semantic = compatible ? cosineSimilarity(queryEmb, itemEmb) : 0;
      const item = this.rowToItem(row);
      const domainScore = computeDomainRelevance(domainSignal, item.tags, item.title, item.id);
      return {
        scopedId: String(row.scoped_id),
        item,
        semantic,
        domainScore,
        compatible,
      };
    });

    const semanticSorted = [...semanticScored].sort((a, b) => b.semantic - a.semantic);
    const semanticRankMap = new Map<string, number>();
    semanticSorted.forEach((entry, idx) => semanticRankMap.set(entry.scopedId, idx + 1));

    const effectiveMinRel =
      params.minRelevanceThreshold !== undefined
        ? minRel
        : queryModelId.startsWith("lexical-")
        ? Math.max(minRel, 0.28)
        : minRel;
    const k = 60;
    const fused: RetrievalHit[] = semanticScored
      .filter((entry) => ftsRankMap.has(entry.scopedId) || entry.domainScore >= 0.4 || (entry.compatible && entry.semantic >= effectiveMinRel))
      .map(({ scopedId, item, semantic, domainScore, compatible }) => {
        const kwRank = ftsRankMap.get(scopedId) ?? null;
        const semRank = semanticRankMap.get(scopedId) ?? 999;
        const rrf = (kwRank ? 1.25 / (k + kwRank) : 0) + (compatible ? 1.0 / (k + semRank) : 0);
        const authorityBoost = 0.8 + 0.2 * (item.credibilityScore * item.confidence);
        const projectBoost = params.projectId && item.projectId === params.projectId ? 1.15 : 1.0;
        // Domain-aware reranking so specific project intent outweighs generic terms like "booking" or "showcase"
        const domainBoost = domainScore * 0.08 * (domainSignal.confidence || 1);
        const score = Number((rrf * authorityBoost * projectBoost + Math.max(0, semantic) * 0.05 + domainBoost).toFixed(6));

        return {
          item,
          score,
          keywordRank: kwRank,
          semanticScore: Number(semantic.toFixed(4)),
          matchReason: `Hybrid match (FTS5=${kwRank ? `#${kwRank}` : "none"}, semantic=${semantic.toFixed(3)}, domain=${domainSignal.domain}:${domainScore.toFixed(2)}, queryModel=${queryModelId})`,
        };
      });

    if (fused.length === 0) {
      return {
        abstained: true,
        reason: `No knowledge item met minimum relevance threshold (${minRel}) or keyword match for query "${query}".`,
        hits: [],
        skippedIncompatibleModels,
        detectedDomain: domainSignal.domain,
        domainConfidence: domainSignal.confidence,
        originalQuery: query,
        expandedQuery,
      };
    }

    return {
      abstained: false,
      reason: null,
      hits: fused.sort((a, b) => b.score - a.score).slice(0, topK),
      skippedIncompatibleModels,
      detectedDomain: domainSignal.domain,
      domainConfidence: domainSignal.confidence,
      originalQuery: query,
      expandedQuery,
    };
  }

  public async retrieveHybridWithAbstentionAsync(
    params: {
      query: string;
      topK?: number;
      category?: KnowledgeCategory;
      epistemicType?: EpistemicType;
      projectId?: string | null;
      callerProjectId?: string | null;
      includeStatuses?: ValidationStatus[];
      minConfidence?: number;
      minRelevanceThreshold?: number;
    },
    customEmbedder?: (text: string) => Promise<{ vector: Float32Array; modelId: string; dimensions: number; provider?: string; fallbackUsed?: boolean }>
  ) {
    const candidates = this.fetchCandidates(params);
    const emb = customEmbedder ? await customEmbedder(params.query) : await generateEmbedding(params.query);
    const scored = this.scoreCandidatesHybrid(candidates, params.query, emb.vector, emb.modelId, params);
    const matchedRecipes = searchMotionRecipes(params.query, 3).map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      dependencies: r.dependencies,
      license: r.license,
      accessibilityFallback: r.accessibilityFallback,
    }));
    const finalAbstained = scored.abstained && matchedRecipes.length === 0;
    return {
      ...scored,
      abstained: finalAbstained,
      reason: finalAbstained ? scored.reason : null,
      matchedRecipes,
      activeEmbeddingModel: emb.modelId,
      activeEmbeddingDim: emb.dimensions,
      embeddingProvider: emb.provider ?? "custom",
      fallbackUsed: emb.fallbackUsed ?? false,
    };
  }

  public async retrieveHybridAsync(
    params: Parameters<KnowledgeStore["retrieveHybridWithAbstentionAsync"]>[0],
    customEmbedder?: Parameters<KnowledgeStore["retrieveHybridWithAbstentionAsync"]>[1]
  ): Promise<RetrievalHit[]> {
    const res = await this.retrieveHybridWithAbstentionAsync(params, customEmbedder);
    return res.hits;
  }

  public retrieveHybridWithAbstention(params: {
    query: string;
    topK?: number;
    category?: KnowledgeCategory;
    epistemicType?: EpistemicType;
    projectId?: string | null;
    callerProjectId?: string | null;
    includeStatuses?: ValidationStatus[];
    minConfidence?: number;
    minRelevanceThreshold?: number;
  }): { abstained: boolean; reason: string | null; hits: RetrievalHit[] } {
    const candidates = this.fetchCandidates(params);
    const queryEmb = computeLocalEmbedding(params.query);
    const res = this.scoreCandidatesHybrid(candidates, params.query, queryEmb, "lexical-semantic-v2.1-128d", params);
    return { abstained: res.abstained, reason: res.reason, hits: res.hits };
  }

  public retrieveHybrid(params: {
    query: string;
    topK?: number;
    category?: KnowledgeCategory;
    epistemicType?: EpistemicType;
    projectId?: string | null;
    callerProjectId?: string | null;
    includeStatuses?: ValidationStatus[];
    minConfidence?: number;
    minRelevanceThreshold?: number;
  }): RetrievalHit[] {
    return this.retrieveHybridWithAbstention(params).hits;
  }

  public upsertProjectProfile(profile: Omit<ProjectContextProfile, "updatedAt">): ProjectContextProfile {
    const updatedAt = new Date().toISOString();
    const cleanProfile = redactDeep({ ...profile, updatedAt }).value;

    this.withTransaction(() => {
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
    });

    return cleanProfile;
  }

  public getProjectProfile(projectId: string, callerProjectId?: string | null): ProjectContextProfile | null {
    this.authorizeProjectAccess(projectId, callerProjectId);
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
    const scopeKey = computeScopeKey(projectId);
    const exact = this.db
      .prepare("SELECT id FROM knowledge_items WHERE content_hash = ? AND (scope_key = '__global__' OR scope_key = ?) LIMIT 1")
      .get(hash, scopeKey) as { id: string } | undefined;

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
    const newNeg = /\b(never|avoid|do not|no |forbid|prohibit|ignore)\b/.test(newLower);
    const conflicts: string[] = [];

    for (const hit of hits) {
      if (hit.semanticScore < 0.3 && !hit.keywordRank) continue;
      const oldLower = hit.item.content.toLowerCase();
      const oldNeg = /\b(never|avoid|do not|no |forbid|prohibit|ignore)\b/.test(oldLower);
      if (newNeg !== oldNeg) {
        conflicts.push(hit.item.id);
      }
    }
    return conflicts;
  }

  private createSnapshotRaw(reason: string): number {
    const rows = this.db.prepare("SELECT * FROM knowledge_items ORDER BY scoped_id ASC").all() as Array<Record<string, unknown>>;
    const itemsWithVectors = rows.map((r) => {
      const rawBuf = r.embedding_blob as Uint8Array;
      return {
        ...this.rowToItem(r),
        embeddingBlobBase64: Buffer.from(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength).toString("base64"),
      };
    });
    const safePayload = JSON.stringify(redactDeep(itemsWithVectors).value);
    const res = this.db
      .prepare("INSERT INTO knowledge_snapshots (reason, snapshot_json, created_at) VALUES (?, ?, ?)")
      .run(redactSecrets(reason).sanitized, safePayload, new Date().toISOString());
    return Number(res.lastInsertRowid);
  }

  public createSnapshot(reason: string): number {
    return this.withTransaction(() => this.createSnapshotRaw(reason));
  }

  public rollbackToSnapshot(snapshotVersion: number, actor = "human-reviewer"): { restoredCount: number; snapshotVersion: number } {
    return this.withTransaction(() => {
      const row = this.db
        .prepare("SELECT snapshot_json FROM knowledge_snapshots WHERE snapshot_version = ?")
        .get(snapshotVersion) as { snapshot_json: string } | undefined;

      if (!row) {
        throw new Error(`Snapshot version ${snapshotVersion} not found.`);
      }

      const items = JSON.parse(row.snapshot_json) as Array<KnowledgeItem & { embeddingBlobBase64?: string }>;
      this.db.exec("DELETE FROM knowledge_items; DELETE FROM knowledge_fts;");
      for (const entry of items) {
        const { embeddingBlobBase64, ...item } = entry;
        if (embeddingBlobBase64) {
          const buf = Buffer.from(embeddingBlobBase64, "base64");
          const vec = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / Float32Array.BYTES_PER_ELEMENT);
          this.upsertKnowledgeItemRaw(item, {
            vector: vec,
            modelId: item.embeddingModel ?? "restored-snapshot",
            dimensions: item.embeddingDim ?? vec.length,
          });
        } else {
          this.upsertKnowledgeItemRaw(item);
        }
      }
      this.logAudit("knowledge_rollback", actor, null, { snapshotVersion, restoredCount: items.length });
      return { restoredCount: items.length, snapshotVersion };
    });
  }

  public exportKnowledge(projectId?: string | null, callerProjectId?: string | null): {
    exportedAt: string;
    redactedSecretsCount: number;
    items: KnowledgeItem[];
  } {
    this.authorizeProjectAccess(projectId, callerProjectId);
    const rows = projectId
      ? (this.db.prepare("SELECT * FROM knowledge_items WHERE project_id IS NULL OR project_id = ?").all(projectId) as Array<Record<string, unknown>>)
      : (this.db.prepare("SELECT * FROM knowledge_items WHERE project_id IS NULL").all() as Array<Record<string, unknown>>);

    const items = rows.map((r) => this.rowToItem(r));
    const { value, redactedCount } = redactDeep(items);
    return {
      exportedAt: new Date().toISOString(),
      redactedSecretsCount: redactedCount,
      items: value,
    };
  }

  public getRawDb(): DatabaseSync {
    return this.db;
  }

  public close() {
    this.db.close();
  }
}
