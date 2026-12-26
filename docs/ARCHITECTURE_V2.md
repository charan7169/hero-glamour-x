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

---

## 7. V2.0 Autonomous Research, Patterns, Lab, Preferences & Antigravity Integration

### Research Providers (`src/research/engine.ts`)
- **Creative Inspiration**: Awwwards, Cosmos.so, Siteinspire, Godly, Behance, Dribbble, Hover States, Curated.design, Lapa Ninja, Are.na, CSS Design Awards, Land-book, One Page Love, Muzli, Designspiration.
- **Creative Implementation**: Codrops, GitHub Open Source, CodePen, StackBlitz, Three.js Examples, React Three Fiber Docs, GSAP Docs, Shadertoy, MDN Web Docs, web.dev, Motion Docs.
- **Free Templates & Component Libraries**: HTML5 UP, Webflow Cloneables, Start Bootstrap, Astro Themes, ThemeWagon Free, Cruip Open Templates, Creative Tim Free, shadcn/ui, React Bits, Aceternity UI, Magic UI, Radix UI, Headless UI.
- Extensible at runtime via `registerResearchProvider(provider)`.

### Example Natural-Language Commands (`interpret_and_execute_command`)
- `"Learn advanced scroll-driven WebGL animation from Awwwards and Codrops."`
- `"Study five free portfolio templates and learn their architecture."`
- `"Remember my design preferences."`
- `"Improve your ability to evaluate WebGL resource cleanup."`
- `"Build a website using the best relevant knowledge you have learned."`

### Antigravity Integration & Honest Execution Boundaries
- **Executed by MCP Server**: SQLite hybrid RAG storage & retrieval, pattern library, user preference resolution, AST/CSS/JS layered static evaluation, SSRF-safe HTTP fetching, GitHub license verification, sandboxed experiment evaluation, proposal approval/rollback, and management dashboard (`GET /dashboard`).
- **Executed by Host / Antigravity Agent**: Live Playwright/Chromium browser rendering, screenshot capture, vision-based visual inspection, and terminal/git operations. The MCP server never claims to retrain the underlying LLM or inspect visuals from HTML alone when screenshots were not supplied.

### Known Limitations
- Local 128-dim semantic+subword embeddings run zero-cost offline; plugging in a remote neural embedding model is optional via `computeLocalEmbedding` extension.
- Android Kotlin evaluation uses heuristics until a Gradle/Kotlin compiler AST plugin is attached (`kotlin-ast-compiler` is explicitly reported in `untestedAreas`).
- Live external provider fetches depend on outbound internet access and public rate limits; permissive curated fallbacks activate when offline.

---

## 8. V2.1–V2.3 Before-and-After Comparison, Security & Reproduction

### Before vs. After Capability Comparison
| Area | V2.0 Baseline | V2.1–V2.3 Verified Upgrade |
|---|---|---|
| **DB Keys & Collisions** | Single `id TEXT PRIMARY KEY` | Composite `scoped_id` + `UNIQUE(id, scope_key)` + `authorizeProjectAccess` |
| **Transactions & Migrations** | Non-transactional upserts; no migration table | `schema_migrations` + `BEGIN IMMEDIATE ... COMMIT/ROLLBACK` across writes/rollbacks |
| **Embeddings & RAG** | 128-d hashing only; no abstention | Pluggable `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2`) / remote API / concept-expanded fallback + chunking + `retrieveHybridWithAbstention` |
| **Secret Redaction** | Top-level strings only | Recursive `redactDeep()` across tags, provenance, metadata, proposals, logs & exports |
| **Cloud Auth & Proxy** | Open when `MCP_AUTH_TOKEN` unset; trusted `X-Forwarded-For` | Fail-closed (`503`/`401`) when token missing in prod; `TRUST_PROXY=true` required for XFF; strict CORS |
| **SSRF Protection** | Hostname regex only; buffered body | DNS `lookup({ all: true })` private/CGNAT/IPv4-mapped IPv6 blocking + hop-by-hop redirect check + streaming byte limit |
| **Research Engine** | Homepage title/excerpt only | Query-specific Codrops RSS, GitHub Search API (SPDX check), MDN Search API |
| **Browser & Experiment Lab** | Static AST check only | Sandboxed Playwright Chromium/Edge (`1440x900`, `768x1024`, `390x844`), screenshots, overflow/tap-target/tab/reduced-motion/WebGL recovery |
| **Command Execution** | Stateless plan + single call | Persistent SQLite 12-step `WorkflowEngine` (`execute_learning_workflow`, `get_workflow_job`, `cancel_workflow_job`) |

### Remaining Honest Limitations
1. Default test/offline mode uses `lexical-semantic-v2.1-128d` unless `UIUX_EMBEDDING_PROVIDER=transformers` (downloads ~23MB HuggingFace ONNX model on first run) or `UIUX_EMBEDDING_PROVIDER=remote` is set.
2. Vision-model screenshot critique requires an external vision model or host Antigravity agent; Playwright captures screenshots and DOM/layout/WebGL telemetry deterministically.
3. Live external provider adapters (`api.github.com`, `tympanus.net`, `developer.mozilla.org`) depend on outbound internet and upstream rate limits.

### Exact Reproduction Instructions
```bash
git checkout feat/design-intelligence-v2
npm install
npm run build
npm test
npm audit
```
To run the cloud MCP server locally:
```bash
set ALLOW_UNAUTHENTICATED_LOCAL=true
npm run start:cloud
```
