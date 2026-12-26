# Universal UI/UX MCP v2 — Evidence-Driven Design Intelligence Architecture

> Branch: `feat/design-intelligence-v2` (isolated from `main`; `mc-vidhu-*` directories untouched).

---

## 1. System Architecture

```mermaid
flowchart TD
    Client["MCP Client (Claude / ChatGPT / Freebuff / IDE)"] -->|Stdio| Stdio["src/index.ts"]
    Client -->|HTTP + Bearer Auth + Rate Limit| Cloud["src/cloud.ts"]
    Stdio --> Factory["src/serverFactory.ts"]
    Cloud --> Factory

    Factory --> RAG["Hybrid RAG Store (src/knowledge/store.ts)"]
    Factory --> Eval["Layered Evaluator (src/evaluation/layeredEvaluator.ts)"]
    Factory --> Evo["Controlled Self-Evolution (src/evolution/pipeline.ts)"]
    Factory --> Sec["Security Guard (src/security/guard.ts)"]

    RAG --> SQLite[("SQLite (node:sqlite)\nknowledge_items + FTS5 + Float32 Vectors\nproject_profiles + snapshots + audit_logs")]
    Eval --> Parsers["parse5 HTML5 AST + PostCSS AST + Acorn JS AST\n+ Optional Browser Telemetry"]
```

---

## 2. Storage Decision & Knowledge Database Schema

### Storage Evaluation
- **Chosen**: **Node.js Built-in `node:sqlite` (`DatabaseSync`, Node v24.22.1) + FTS5 + 128-dim L2-Normalized `Float32Array` BLOBs**.
- **Why**: Zero native C++ build friction on Windows/Linux/Render, ACID transactions, native `FTS5` BM25 keyword search, exact metadata filtering, and ~0.8ms hybrid Reciprocal Rank Fusion (`RRF`) latency. External vector DBs (Qdrant/Pinecone) add network latency and hosting dependencies unnecessary for sub-10k curated design knowledge items.

### SQLite Schema (`data/uiux-knowledge.sqlite`)
1. `knowledge_items`: `id`, `version`, `category` (`usability-principle` | `visual-preference` | `project-requirement` | `pattern` | `anti-pattern` | `incident`), `epistemic_type` (`universal` | `contextual` | `project-specific`), `title`, `content`, `tags_json`, `source_url`, `provenance`, `license`, `credibility_score`, `confidence`, `validation_status` (`candidate` | `validated` | `trusted` | `deprecated` | `rejected`), `project_id` (`NULL` = global; non-null = strict project isolation), `content_hash`, `embedding_blob`, `created_at`, `updated_at`.
2. `knowledge_fts`: `VIRTUAL TABLE USING fts5(id UNINDEXED, title, content, tags)`.
3. `project_profiles`: `project_id`, `brand_name`, `creative_direction`, `audience`, `accessibility_constraints_json`, `performance_budgets_json`, `client_decisions_json`, `updated_at`.
4. `evolution_proposals`: `id`, `item_id`, `action`, `outcome_type`, `proposed_json`, `evidence_json`, `conflict_ids_json`, `status` (`pending_review` | `approved` | `rejected` | `rolled_back`), `reviewer`, `created_at`, `reviewed_at`.
5. `knowledge_snapshots` & `audit_logs`: Versioned full-KB snapshots and immutable event trail.

---

## 3. MCP Tool Schemas (v1 Backward-Compatible + v2 Intelligence)

### Preserved v1 Tools
- `list_design_modes`, `get_design_system`, `generate_ui_scaffold`, `audit_ui_code` (now backed by `evaluateUiLayered` while keeping `mode`, `score`, `grade`, `issues`, `passedChecks`), `generate_native_ai_asset`, `blend_ai_asset`, `plan_chained_ltx_video`, `generate_ltx_video`, `tool_limits_lookup`, `plan_promo_storyboard`, `build_ffmpeg_pipeline`, `select_website_template`, `wan2gp_status`, `plan_wan2gp_job`.

### New v2 Tools
| Tool | Purpose | Key Inputs |
|---|---|---|
| `retrieve_design_knowledge` | Hybrid FTS5 + semantic RRF retrieval with project isolation | `query`, `topK`, `category?`, `epistemicType?`, `projectId?`, `minConfidence` |
| `upsert_project_profile` | Store brand direction, audience, a11y & perf budgets | `projectId`, `brandName`, `creativeDirection`, `performanceBudgets`, `clientDecisions` |
| `evaluate_ui_layered` | Multi-layer AST + architecture + direction + runtime evaluation | `code`, `mode`, `platform`, `projectId?`, `browserTelemetry?` |
| `propose_knowledge_update` | Queue outcome/lesson with dedup, conflict check & credibility | `action`, `outcomeType`, `category`, `epistemicType`, `title`, `content`, `provenance` |
| `review_knowledge_proposal` | Human approval gate (snapshots before promotion) | `proposalId`, `decision` (`approve` \| `reject`), `reviewer` |
| `list_knowledge_proposals` | Inspect pending/approved/rejected proposals | `status?` |
| `rollback_knowledge_version` | Restore KB to prior snapshot version | `snapshotVersion`, `actor` |
| `run_retrieval_benchmark` | Measure Precision@K, Recall@K, MRR, and latency | `topK` |
| `sanitize_external_reference` | Wrap untrusted web data & strip injection/secrets | `rawContent`, `sourceUrl?` |
| `export_knowledge_safe` | Export knowledge with secret redaction | `projectId?` |
| `get_knowledge_audit_logs` | Inspect immutable evolution & rollback audit trail | `limit` |

---

## 4. Baseline vs. v2 Evaluation & Retrieval Benchmarks

- **Baseline (`v1` regex-only `auditUiCode`)**: `auditUiCode({ code: "<div>Hello</div>", mode: "anti-ai-slop", platform: "web" })` returned `score: 100, grade: "A+"`.
- **v2 (`evaluateUiLayered`)**:
  - `<div>Hello</div>` scores `< 80`, explicitly marks `runtimeVerified: false`, lists `untestedAreas` (`browser-functional`, `responsive-screenshot`, `accessibility-runtime`, `performance-runtime`, `css-ast`, `js-ast`), and caps static-only evaluations at `88/100`.
  - Reports 7 separate dimension scores: `designQuality`, `usability`, `accessibility`, `performance`, `maintainability`, `originality`, `clientCompliance`.
- **Hybrid RAG Benchmark (`runRetrievalBenchmark(store, 3)`)**:
  - 6 curated test queries across WCAG, touch targets, WebGL lifecycle, and video/FFmpeg incidents: **`meanRecallAtK: 1.000`**, **`meanReciprocalRank: 0.917`**, **`totalMs: ~4.9ms`**.

---

## 5. Security Controls

1. **Dependencies**: Upgraded `zod` to `^4.6.6` (`npm audit` -> **0 vulnerabilities**; resolved `zod <4.6.6` GHSA-mrhx-c7xc-m3w5).
2. **Authentication**: `MCP_AUTH_TOKEN` enforces constant-time `timingSafeEqual` Bearer / `X-API-Key` validation on `/mcp` and `/api/*`.
3. **CORS Restriction**: `ALLOWED_ORIGINS` comma-separated allowlist with `Vary: Origin`.
4. **Rate Limiting & Payload Bounds**: Sliding-window rate limiter (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`) and `1 MB` hard JSON body cap.
5. **Secret Redaction**: `redactSecrets()` strips `hf_...`, `sk-...`, `ghp_...`, `AIza...`, 32-char hex keys, and `Bearer ...` tokens before DB persistence, audit logs, and exports.
6. **Untrusted Web Data**: `sanitizeUntrustedContent()` wraps external retrieved text in `[UNTRUSTED_EXTERNAL_DATA]` and neutralizes `ignore previous instructions` / `<script>` payloads.

---

## 6. Migration & Rollback Procedures

### Migration from v1 (`main`) to v2 (`feat/design-intelligence-v2`)
1. `npm install` (installs `zod@^4.6.6`, `parse5`, `postcss`, `acorn`).
2. `npm run build && npm test` (verifies TypeScript compilation and all 5 test suites).
3. Set optional production env vars on Render: `MCP_AUTH_TOKEN`, `ALLOWED_ORIGINS`, `UIUX_KB_PATH`.

### Rollback Procedures
- **Knowledge Base Rollback**: Call `rollback_knowledge_version` with the pre-change `snapshotVersion` returned by `review_knowledge_proposal` (or logged in `audit_logs`).
- **Code / Deployment Rollback**: Because v2 is isolated on `feat/design-intelligence-v2`, `git checkout main` or redeploying `main` restores v1 immediately with zero data impact.
