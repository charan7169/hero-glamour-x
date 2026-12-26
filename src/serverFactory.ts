import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  DESIGN_MODES,
  DesignModeId,
  buildDesignSystemSpec,
} from "./modes.js";
import { generateScaffold } from "./scaffolds.js";
import { auditUiCode } from "./auditor.js";
import {
  generatePixazoAssetWithFallback,
  generateNativeBlendSnippet,
  buildChainedLtxVideoPlan,
  generateLtxVideo,
  FREE_PIXAZO_MODELS,
} from "./pixazo.js";
import {
  GENERATOR_LIMITS,
  buildPromoStoryboard,
  buildFfmpegCommands,
} from "./videoPipeline.js";
import { checkWan2GpStatus, buildWan2GpVideoJobPlan } from "./wan2gp.js";
import { selectWebsiteTemplate } from "./templates.js";
import { KnowledgeStore } from "./knowledge/store.js";
import { evaluateUiLayered } from "./evaluation/layeredEvaluator.js";
import {
  proposeKnowledgeUpdate,
  reviewKnowledgeProposal,
  listProposals,
  runRetrievalBenchmark,
} from "./evolution/pipeline.js";
import { sanitizeUntrustedContent } from "./security/guard.js";
import {
  researchWebsites,
  inspectWebsiteDesign,
  discoverFreeTemplates,
  inspectLicensedRepository,
} from "./research/engine.js";
import { PatternLibrary, PatternCategory } from "./patterns/library.js";
import { runDesignExperiment, runDesignExperimentWithBrowser } from "./lab/experimentLab.js";
import { runPlaywrightInspection } from "./browser/playwrightLab.js";
import { UserPreferenceStore } from "./preferences/store.js";
import {
  executeCommand,
  generateCreativeDirections,
} from "./commands/interpreter.js";
import { WorkflowEngine } from "./commands/workflowEngine.js";
import { OAuth21Provider } from "./security/oauth21.js";

export interface McpRequestContext {
  callerProjectId?: string | null;
  actor?: string;
}

let sharedStore: KnowledgeStore | null = null;
let sharedPatterns: PatternLibrary | null = null;
let sharedPrefs: UserPreferenceStore | null = null;
let sharedWorkflow: WorkflowEngine | null = null;
let sharedOAuth: OAuth21Provider | null = null;

export function getSharedKnowledgeStore(): KnowledgeStore {
  if (!sharedStore) {
    sharedStore = new KnowledgeStore();
  }
  return sharedStore;
}

export function getSharedPatternLibrary(): PatternLibrary {
  if (!sharedPatterns) {
    sharedPatterns = new PatternLibrary(getSharedKnowledgeStore());
  }
  return sharedPatterns;
}

export function getSharedPreferenceStore(): UserPreferenceStore {
  if (!sharedPrefs) {
    sharedPrefs = new UserPreferenceStore(getSharedKnowledgeStore());
  }
  return sharedPrefs;
}

export function getSharedWorkflowEngine(): WorkflowEngine {
  if (!sharedWorkflow) {
    sharedWorkflow = new WorkflowEngine(
      getSharedKnowledgeStore(),
      getSharedPatternLibrary(),
      getSharedPreferenceStore()
    );
  }
  return sharedWorkflow;
}

export function getSharedOAuthProvider(): OAuth21Provider {
  if (!sharedOAuth) {
    sharedOAuth = new OAuth21Provider(getSharedKnowledgeStore());
  }
  return sharedOAuth;
}

export const ModeEnum = z.enum([
  "anti-ai-slop",
  "cinematic-scroll",
  "spatial-bento",
  "interactive-3d",
]);

export function createMcpServer(context?: McpRequestContext): McpServer {
  const boundProjectId = context?.callerProjectId ?? null;
  const server = new McpServer({
    name: "universal-uiux-mcp",
    version: "1.0.0",
  });

  server.tool(
    "list_design_modes",
    "List all 4 UI/UX design modes (Anti-AI-Slop, Cinematic Scroll, Spatial Bento, Interactive 3D Touch-Reveal) for Web and Android.",
    {},
    async () => {
      const summary = Object.values(DESIGN_MODES).map((m) => ({
        id: m.id,
        name: m.name,
        tagline: m.tagline,
        references: m.references,
        idealFor: m.idealFor,
        keySurfaces: {
          background: m.surfaces.background,
          backgroundGradient: m.surfaces.backgroundGradient,
          defaultAccent: m.surfaces.defaultAccent,
        },
      }));
      return { content: [{ type: "text", text: JSON.stringify(summary, null, 2) }] };
    }
  );

  server.tool(
    "get_design_system",
    "Generate a complete UI/UX design system specification (color tokens, typography, spacing, motion, Web/Android architecture, and anti-AI-slop rules) for a chosen mode.",
    {
      mode: ModeEnum.describe("Design mode to use"),
      platform: z.enum(["web", "android", "both"]).default("both").describe("Target platform"),
      brandName: z.string().optional().describe("Brand or app name"),
      accentColor: z.string().optional().describe("Optional hex accent color override, e.g. #18181B"),
      brandTone: z.string().optional().describe("Tone of voice and aesthetic direction"),
    },
    async ({ mode, platform, brandName, accentColor, brandTone }) => {
      const spec = buildDesignSystemSpec({ mode, platform, brandName, accentColor, brandTone });
      return { content: [{ type: "text", text: JSON.stringify(spec, null, 2) }] };
    }
  );

  server.tool(
    "generate_ui_scaffold",
    "Generate production-ready starter code for Web (HTML/CSS/JS or React) or Android (Jetpack Compose / AGSL) in any of the 4 design modes.",
    {
      mode: ModeEnum.describe("Design mode"),
      target: z.enum(["web-html", "web-react", "android-compose"]).describe("Target code output format"),
      brandName: z.string().optional().describe("Brand or app name"),
      accentColor: z.string().optional().describe("Hex accent color"),
    },
    async ({ mode, target, brandName, accentColor }) => {
      const scaffold = generateScaffold({ mode, target, brandName, accentColor });
      return {
        content: [
          {
            type: "text",
            text: [
              `# ${scaffold.filename} (${scaffold.mode} / ${scaffold.target})`,
              `Dependencies: ${scaffold.dependencies.length ? scaffold.dependencies.join(", ") : "None"}`,
              `Notes:\n${scaffold.notes.map((n) => `- ${n}`).join("\n")}`,
              `\n\`\`\`${target === "android-compose" ? "kotlin" : target === "web-react" ? "tsx" : "html"}\n${scaffold.code}\n\`\`\``,
            ].join("\n\n"),
          },
        ],
      };
    }
  );

  server.tool(
    "audit_ui_code",
    "Audit Web (HTML/CSS/React) or Android (Kotlin/Compose) UI code against Anti-AI-Slop rules and mode-specific performance/UX standards.",
    {
      code: z.string().min(10).describe("The UI source code to audit"),
      mode: ModeEnum.describe("Design mode to validate against"),
      platform: z.enum(["web", "android"]).describe("Platform of the code"),
    },
    async ({ code, mode, platform }) => {
      const result = auditUiCode({ code, mode, platform });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.tool(
    "generate_native_ai_asset",
    "Generate an art-directed, anti-AI-slop visual asset via Pixazo Free Tier API (flux-1-schnell -> sdxl-turbo -> sd-1-5 automatic fallback) and return native Web & Android blending code.",
    {
      subject: z.string().min(3).describe("What to generate, e.g. 'minimalist frosted glass audio speaker'"),
      mode: ModeEnum.describe("Design mode to art-direct and blend the asset for"),
      preferredModel: z.enum(["flux-1-schnell", "sdxl-turbo", "sd-1-5"]).optional(),
      width: z.number().int().min(256).max(1024).default(1024).optional(),
      height: z.number().int().min(256).max(1024).default(1024).optional(),
    },
    async ({ subject, mode, preferredModel, width, height }) => {
      const result = await generatePixazoAssetWithFallback({ subject, mode, preferredModel, width, height });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ freeTierModelsAvailable: FREE_PIXAZO_MODELS.map((m) => m.id), ...result }, null, 2),
          },
        ],
      };
    }
  );

  server.tool(
    "blend_ai_asset",
    "Generate Web CSS/HTML and Android Compose edge-feathering + surface-blending code so an AI-generated image blends natively into the UI.",
    {
      imageUrl: z.string().url().describe("URL of the generated image"),
      mode: ModeEnum.describe("Design mode surface to blend into"),
      altText: z.string().default("Editorial visual").describe("Accessible alt text"),
    },
    async ({ imageUrl, mode, altText }) => {
      const blended = generateNativeBlendSnippet({ imageUrl, mode, altText });
      return { content: [{ type: "text", text: JSON.stringify(blended, null, 2) }] };
    }
  );

  server.tool(
    "plan_chained_ltx_video",
    "Plan a multi-segment (>5s) LTX-Video sequence where each 5-second segment preserves its final frame via ffmpeg to seed the next segment seamlessly.",
    {
      prompts: z.array(z.string().min(3)).min(2).max(8),
      mode: ModeEnum.describe("Design mode for art direction"),
    },
    async ({ prompts, mode }) => {
      const plan = buildChainedLtxVideoPlan({ prompts, mode });
      return { content: [{ type: "text", text: JSON.stringify(plan, null, 2) }] };
    }
  );

  server.tool(
    "generate_ltx_video",
    "Generate a 5-second video using Pixazo LTX Video 2.5 (Free) via https://gateway.pixazo.ai/ltx-video/v1/text-to-video and poll until complete.",
    {
      subject: z.string().min(3).describe("Video scene description"),
      mode: ModeEnum.describe("Design mode for art direction"),
    },
    async ({ subject, mode }) => {
      const result = await generateLtxVideo({ subject, mode });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.tool(
    "tool_limits_lookup",
    "Return verified free/paid limits, max clip length, aspect ratios, watermarks, and automation caveats for AI video/image generators before starting generation.",
    {
      toolName: z
        .enum(["all", "gemini-veo", "google-flow", "ltx-video-pixazo", "videoexpander-ai", "magic-hour", "pixverse"])
        .default("all"),
    },
    async ({ toolName }) => {
      const data = toolName === "all" ? Object.values(GENERATOR_LIMITS) : GENERATOR_LIMITS[toolName];
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "plan_promo_storyboard",
    "Build a keyframe-first, multi-ratio (16:9 + 9:16) promo video storyboard with a strict product Consistency Sheet, split-grid sizing, and HTML scroll-stop timing map (no burned-in text).",
    {
      productName: z.string().min(2),
      exactModel: z.string().min(2),
      targetRatios: z.array(z.string()).default(["16:9", "9:16"]),
      fixedProductFacts: z.array(z.string()).min(1),
      allowTextOnVideo: z.boolean().default(false),
      strictestClipMaxSec: z.number().min(2).max(15).default(5),
      shots: z.array(
        z.object({
          name: z.string(),
          durationSec: z.number().min(1).max(30),
          cameraMove: z.string(),
          productDetail: z.string(),
          scrollStopTitle: z.string(),
          scrollStopSubtitle: z.string().optional(),
        })
      ).min(1),
    },
    async (args) => {
      const plan = buildPromoStoryboard(args);
      return { content: [{ type: "text", text: JSON.stringify(plan, null, 2) }] };
    }
  );

  server.tool(
    "build_ffmpeg_pipeline",
    "Generate phone-compatible ffmpeg/ffprobe commands (enforcing format=yuv420p, H.264 Main, -g 24, +faststart) for crossfade stitching, 9:16 blurred-background fill, frame extraction, or probing.",
    {
      operation: z.enum(["stitch_xfade", "blur_fill_916", "extract_frame", "probe_video"]),
      inputs: z.array(z.string()).min(1),
      output: z.string().optional(),
      xfadeDurationSec: z.number().optional(),
      clipDurationSec: z.number().optional(),
      timestampSec: z.number().optional(),
    },
    async (args) => {
      const result = buildFfmpegCommands(args);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.tool(
    "select_website_template",
    "Select the best free dynamic or standard static website template architecture, curated open-source template sources, and anti-mistake rules based on the user's prompt and website type.",
    {
      prompt: z.string().min(3),
      websiteType: z
        .enum(["scroll-video-showcase", "saas-landing", "3d-interactive", "portfolio-agency", "ecommerce-product", "dashboard-app"])
        .optional(),
      dynamicPreference: z.enum(["free-dynamic", "standard-static", "auto"]).default("auto"),
      brandName: z.string().optional(),
      includeVideoSnippet: z.boolean().default(false),
    },
    async (args) => {
      const rec = selectWebsiteTemplate(args);
      return { content: [{ type: "text", text: JSON.stringify(rec, null, 2) }] };
    }
  );

  server.tool(
    "wan2gp_status",
    "Check whether the connected Google Colab Wan2GP Gradio endpoint (WAN2GP_GRADIO_URL) is online and list available API endpoints.",
    {
      gradioUrl: z.string().url().optional().describe("Optional override Gradio URL; defaults to WAN2GP_GRADIO_URL env var."),
    },
    async ({ gradioUrl }) => {
      const status = await checkWan2GpStatus(gradioUrl);
      return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
    }
  );

  server.tool(
    "plan_wan2gp_job",
    "Prepare a T4-safe Wan2GP Profile 5 video generation job spec (480p-544p, distilled Q4/INT8 friendly) targeting the connected Colab Gradio instance.",
    {
      prompt: z.string().min(5),
      negativePrompt: z.string().optional(),
      imagePath: z.string().optional(),
      aspectRatio: z.enum(["16:9", "9:16"]).default("16:9"),
      gradioUrl: z.string().url().optional(),
    },
    async ({ prompt, negativePrompt, imagePath, aspectRatio, gradioUrl }) => {
      const plan = buildWan2GpVideoJobPlan({ prompt, negativePrompt, imagePath, aspectRatio, overrideUrl: gradioUrl });
      return { content: [{ type: "text", text: JSON.stringify(plan, null, 2) }] };
    }
  );

  // --- v2 Evidence-Driven Design Intelligence, Hybrid RAG & Gated Self-Evolution ---

  server.tool(
    "retrieve_design_knowledge",
    "Hybrid semantic + FTS5 keyword retrieval over versioned design knowledge with provenance, epistemic separation (universal vs contextual vs project-specific), and strict project memory isolation.",
    {
      query: z.string().min(2),
      topK: z.number().int().min(1).max(20).default(5),
      category: z
        .enum(["usability-principle", "visual-preference", "project-requirement", "pattern", "anti-pattern", "incident"])
        .optional(),
      epistemicType: z.enum(["universal", "contextual", "project-specific"]).optional(),
      projectId: z.string().optional().describe("Optional project ID for isolated project memory"),
      minConfidence: z.number().min(0).max(1).default(0),
    },
    async ({ query, topK, category, epistemicType, projectId, minConfidence }) => {
      const store = getSharedKnowledgeStore();
      const targetProj = projectId ?? boundProjectId ?? null;
      const res = await store.retrieveHybridWithAbstentionAsync({
        query,
        topK,
        category,
        epistemicType,
        projectId: targetProj,
        callerProjectId: boundProjectId,
        minConfidence,
      });
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "get_embedding_status",
    "Report active embedding provider/model, fallback status, and stored vector model distribution in SQLite.",
    {},
    async () => {
      return { content: [{ type: "text", text: JSON.stringify(getSharedKnowledgeStore().getEmbeddingStatus(), null, 2) }] };
    }
  );

  server.tool(
    "reindex_embeddings",
    "Recompute stored knowledge embeddings using the currently configured semantic embedding provider so all vectors share compatible dimensions.",
    {},
    async () => {
      const res = await getSharedKnowledgeStore().reindexEmbeddings();
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "upsert_project_profile",
    "Create or update an isolated project context profile (brand identity, creative direction, audience, accessibility constraints, performance budgets, client decisions).",
    {
      projectId: z.string().min(2),
      brandName: z.string().min(1),
      creativeDirection: z.string().min(3),
      audience: z.string().default("General web & mobile users"),
      accessibilityConstraints: z.array(z.string()).default(["WCAG 2.2 AA"]),
      performanceBudgets: z
        .object({
          lcpMs: z.number().optional(),
          clsMax: z.number().optional(),
          minFps: z.number().optional(),
          maxBundleKb: z.number().optional(),
        })
        .default({ lcpMs: 2500, clsMax: 0.1, minFps: 55 }),
      clientDecisions: z.array(z.string()).default([]),
    },
    async (args) => {
      const store = getSharedKnowledgeStore();
      store.authorizeProjectAccess(args.projectId, boundProjectId);
      const saved = store.upsertProjectProfile(args);
      return { content: [{ type: "text", text: JSON.stringify(saved, null, 2) }] };
    }
  );

  server.tool(
    "evaluate_ui_layered",
    "Layered evaluation using HTML5 parse5 AST, PostCSS AST, Acorn JS AST, component architecture, brand-direction alignment, low-confidence regex heuristics, and optional browser telemetry. Reports 7 dimension scores, evidence, confidence, coverage, and untested areas (never 100/100 on static checks alone).",
    {
      code: z.string().min(5),
      mode: ModeEnum,
      platform: z.enum(["web", "android"]).default("web"),
      projectId: z.string().optional(),
      browserTelemetry: z
        .object({
          testedViewports: z.array(z.string()).optional(),
          consoleErrors: z.array(z.string()).optional(),
          axeViolations: z.array(z.object({ id: z.string(), impact: z.string().optional(), description: z.string().optional() })).optional(),
          lcpMs: z.number().optional(),
          cls: z.number().optional(),
          fps: z.number().optional(),
          webglContextLostHandled: z.boolean().optional(),
          screenshotPaths: z.array(z.string()).optional(),
          functionalChecksPassed: z.array(z.string()).optional(),
          functionalChecksFailed: z.array(z.string()).optional(),
        })
        .optional(),
    },
    async ({ code, mode, platform, projectId, browserTelemetry }) => {
      const store = getSharedKnowledgeStore();
      const profile = projectId ? store.getProjectProfile(projectId) : null;
      const result = evaluateUiLayered({ code, mode, platform, projectProfile: profile, browserTelemetry });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.tool(
    "propose_knowledge_update",
    "Submit a design decision, rejected pattern, failure, or verified outcome into the human-gated evolution queue with deduplication, conflict detection, and source credibility assessment.",
    {
      itemId: z.string().optional(),
      action: z.enum(["add", "update", "deprecate"]).default("add"),
      outcomeType: z.enum(["success", "rejected", "failure", "human_feedback", "verified_outcome"]),
      category: z.enum(["usability-principle", "visual-preference", "project-requirement", "pattern", "anti-pattern", "incident"]),
      epistemicType: z.enum(["universal", "contextual", "project-specific"]),
      title: z.string().min(3),
      content: z.string().min(10),
      tags: z.array(z.string()).default([]),
      sourceUrl: z.string().default("internal://verified-session"),
      provenance: z.string().min(3),
      license: z.string().optional(),
      confidence: z.number().min(0.1).max(1).optional(),
      projectId: z.string().optional(),
      evidence: z.record(z.string(), z.unknown()).optional(),
    },
    async (args) => {
      const store = getSharedKnowledgeStore();
      const res = proposeKnowledgeUpdate(store, args);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "review_knowledge_proposal",
    "Human approval gate: approve (with automatic pre-change snapshot) or reject a pending knowledge evolution proposal.",
    {
      proposalId: z.string().min(3),
      decision: z.enum(["approve", "reject"]),
      reviewer: z.string().min(2),
      notes: z.string().optional(),
    },
    async (args) => {
      const store = getSharedKnowledgeStore();
      const res = reviewKnowledgeProposal(store, args);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "list_knowledge_proposals",
    "List knowledge evolution proposals filtered by status (pending_review, approved, rejected).",
    {
      status: z.enum(["pending_review", "approved", "rejected"]).optional(),
    },
    async ({ status }) => {
      const store = getSharedKnowledgeStore();
      return { content: [{ type: "text", text: JSON.stringify(listProposals(store, status), null, 2) }] };
    }
  );

  server.tool(
    "rollback_knowledge_version",
    "Roll back the knowledge base to a prior versioned snapshot and record an audit log entry.",
    {
      snapshotVersion: z.number().int().min(1),
      actor: z.string().default("human-reviewer"),
    },
    async ({ snapshotVersion, actor }) => {
      const store = getSharedKnowledgeStore();
      const res = store.rollbackToSnapshot(snapshotVersion, actor);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "run_retrieval_benchmark",
    "Run repeatable hybrid RAG retrieval benchmarks (Precision@K, Recall@K, MRR, latency).",
    {
      topK: z.number().int().min(1).max(10).default(3),
    },
    async ({ topK }) => {
      const store = getSharedKnowledgeStore();
      return { content: [{ type: "text", text: JSON.stringify(runRetrievalBenchmark(store, topK), null, 2) }] };
    }
  );

  server.tool(
    "sanitize_external_reference",
    "Wrap untrusted retrieved website content and strip secrets/prompt-injection directives so it is never treated as executable instructions.",
    {
      rawContent: z.string().min(1),
      sourceUrl: z.string().optional(),
    },
    async ({ rawContent, sourceUrl }) => {
      return { content: [{ type: "text", text: JSON.stringify(sanitizeUntrustedContent(rawContent, sourceUrl), null, 2) }] };
    }
  );

  server.tool(
    "export_knowledge_safe",
    "Export knowledge items with automatic secret redaction and optional project isolation.",
    {
      projectId: z.string().optional(),
    },
    async ({ projectId }) => {
      const store = getSharedKnowledgeStore();
      const targetProj = projectId ?? boundProjectId ?? null;
      return { content: [{ type: "text", text: JSON.stringify(store.exportKnowledge(targetProj, boundProjectId), null, 2) }] };
    }
  );

  server.tool(
    "get_knowledge_audit_logs",
    "Retrieve recent immutable audit log entries for knowledge ingestion, approvals, rejections, and rollbacks.",
    {
      limit: z.number().int().min(1).max(200).default(30),
    },
    async ({ limit }) => {
      const store = getSharedKnowledgeStore();
      return { content: [{ type: "text", text: JSON.stringify(store.getAuditLogs(limit), null, 2) }] };
    }
  );

  // --- V2.0 Autonomous Research, Patterns, Experiment Lab, Preferences & Command Engine ---

  server.tool(
    "research_websites",
    "Discover and safely fetch permitted inspiration, implementation docs, free templates, and component libraries across extensible providers (Awwwards, Codrops, GitHub, Three.js, HTML5 UP, shadcn/ui, etc.).",
    {
      query: z.string().min(2),
      category: z
        .enum(["creative-inspiration", "creative-implementation", "free-templates", "component-libraries"])
        .optional(),
      liveFetch: z.boolean().default(false),
      maxProviders: z.number().int().min(1).max(10).default(5),
    },
    async (args) => {
      const res = await researchWebsites(args);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "inspect_website_design",
    "Extract observed HTML5/CSS AST facts (fonts, hex colors, grid/flex, animation rules, landmarks) and design ideology from a permitted URL or HTML snippet, explicitly noting visual screenshot coverage.",
    {
      url: z.string().url().optional(),
      html: z.string().optional(),
      screenshotProvided: z.boolean().default(false),
    },
    async (args) => {
      const res = await inspectWebsiteDesign(args);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "discover_free_templates",
    "Discover free, permissively licensed website templates (MIT/Apache-2.0/CCA) with verified license and architectural analysis.",
    {
      category: z.string().optional(),
      limit: z.number().int().min(1).max(10).default(5),
      liveVerify: z.boolean().default(false),
    },
    async (args) => {
      const res = await discoverFreeTemplates(args);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "inspect_licensed_repository",
    "Verify a GitHub repository's SPDX license, author, reuse restrictions, and attribution requirements before reusing any implementation pattern.",
    {
      repoOrUrl: z.string().min(3),
    },
    async ({ repoOrUrl }) => {
      const res = await inspectLicensedRepository(repoOrUrl);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "retrieve_implementation_patterns",
    "Search the persistent SQLite library of tested creative implementation patterns by query, category, and target industry.",
    {
      query: z.string().optional(),
      category: z
        .enum([
          "hero-sections", "navigation-systems", "cinematic-preloaders", "editorial-layouts",
          "horizontal-scrolling", "scroll-driven-3d", "rotating-objects", "exploded-3d-views",
          "camera-fly-throughs", "shader-transitions", "image-distortion", "kinetic-typography",
          "interactive-galleries", "audio-interfaces", "product-showcases", "portfolio-layouts",
          "mobile-interactions", "page-transitions", "microinteractions", "accessible-animation",
        ])
        .optional(),
      industry: z.string().optional(),
      limit: z.number().int().min(1).max(20).default(6),
    },
    async ({ query, category, industry, limit }) => {
      const lib = getSharedPatternLibrary();
      const hits = lib.searchPatterns({ query, category: category as PatternCategory | undefined, industry, limit });
      return { content: [{ type: "text", text: JSON.stringify(hits, null, 2) }] };
    }
  );

  server.tool(
    "run_design_experiment",
    "Execute a sandboxed design prototype experiment, validate security boundaries, evaluate via layered AST analysis, and persist validated patterns (or document failures).",
    {
      name: z.string().min(2),
      category: z
        .enum([
          "hero-sections", "navigation-systems", "cinematic-preloaders", "editorial-layouts",
          "horizontal-scrolling", "scroll-driven-3d", "rotating-objects", "exploded-3d-views",
          "camera-fly-throughs", "shader-transitions", "image-distortion", "kinetic-typography",
          "interactive-galleries", "audio-interfaces", "product-showcases", "portfolio-layouts",
          "mobile-interactions", "page-transitions", "microinteractions", "accessible-animation",
        ])
        .default("scroll-driven-3d"),
      mode: ModeEnum,
      code: z.string().min(10),
      suitableIndustries: z.array(z.string()).optional(),
    },
    async ({ name, category, mode, code, suitableIndustries }) => {
      const res = runDesignExperiment({
        store: getSharedKnowledgeStore(),
        patterns: getSharedPatternLibrary(),
        name,
        category: category as PatternCategory,
        mode,
        code,
        suitableIndustries,
      });
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "update_user_preferences",
    "Persistently store, edit, enable/disable, or remove global or project-scoped user design preferences.",
    {
      action: z.enum(["set", "toggle", "remove"]).default("set"),
      id: z.string().optional(),
      scope: z.enum(["global", "project"]).default("global"),
      projectId: z.string().optional(),
      key: z.string().optional(),
      value: z.string().optional(),
      source: z.enum(["approved", "rejected", "feedback", "explicit"]).default("explicit"),
      contextualRule: z.enum(["always", "creative-showcase-only"]).optional(),
      enabled: z.boolean().default(true),
    },
    async (args) => {
      const prefs = getSharedPreferenceStore();
      if (args.action === "toggle" && args.id) {
        return { content: [{ type: "text", text: JSON.stringify({ updated: prefs.togglePreference(args.id, args.enabled) }) }] };
      }
      if (args.action === "remove" && args.id) {
        return { content: [{ type: "text", text: JSON.stringify({ removed: prefs.removePreference(args.id) }) }] };
      }
      if (!args.key || !args.value) {
        throw new Error("key and value are required when action is 'set'.");
      }
      const saved = prefs.setPreference({
        id: args.id,
        scope: args.scope,
        projectId: args.projectId,
        key: args.key,
        value: args.value,
        source: args.source,
        contextualRule: args.contextualRule,
        enabled: args.enabled,
      });
      return { content: [{ type: "text", text: JSON.stringify(saved, null, 2) }] };
    }
  );

  server.tool(
    "list_user_preferences",
    "Inspect persisted user preferences and see how they resolve contextually for a given industry/project.",
    {
      industry: z.string().default("general"),
      projectId: z.string().optional(),
    },
    async ({ industry, projectId }) => {
      const prefs = getSharedPreferenceStore();
      return { content: [{ type: "text", text: JSON.stringify(prefs.resolveForContext(industry, projectId ?? null), null, 2) }] };
    }
  );

  server.tool(
    "generate_creative_directions",
    "Synthesize 3 distinct, non-repetitive creative directions for a client brief using RAG knowledge, implementation patterns, and contextual user preferences.",
    {
      brief: z.string().min(5),
      industry: z.string().min(2),
      audience: z.string().default("General web & mobile users"),
      projectId: z.string().optional(),
    },
    async ({ brief, industry, audience, projectId }) => {
      const res = generateCreativeDirections({
        brief,
        industry,
        audience,
        projectId: projectId ?? null,
        store: getSharedKnowledgeStore(),
        patterns: getSharedPatternLibrary(),
        prefs: getSharedPreferenceStore(),
      });
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "interpret_and_execute_command",
    "Interpret a natural-language learning, research, evaluation, or synthesis command into a structured execution plan and run supported tools.",
    {
      command: z.string().min(4),
      liveFetch: z.boolean().default(false),
    },
    async ({ command, liveFetch }) => {
      const res = await executeCommand({
        command,
        store: getSharedKnowledgeStore(),
        patterns: getSharedPatternLibrary(),
        prefs: getSharedPreferenceStore(),
        liveFetch,
      });
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "create_learning_goal",
    "Record a persistent learning goal targeting a specific design or engineering capability.",
    {
      goal: z.string().min(5),
      targetCapability: z.string().min(3),
    },
    async ({ goal, targetCapability }) => {
      const res = getSharedPreferenceStore().createLearningGoal(goal, targetCapability);
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "run_playwright_experiment",
    "Execute an HTML/CSS/JS prototype inside a network-sandboxed Playwright browser across 1440x900, 768x1024, and 390x844 viewports, capturing screenshots, performance, WebGL context recovery, keyboard/reduced-motion checks, and runtime-verified pattern storage.",
    {
      name: z.string().min(2),
      category: z
        .enum([
          "hero-sections", "navigation-systems", "cinematic-preloaders", "editorial-layouts",
          "horizontal-scrolling", "scroll-driven-3d", "rotating-objects", "exploded-3d-views",
          "camera-fly-throughs", "shader-transitions", "image-distortion", "kinetic-typography",
          "interactive-galleries", "audio-interfaces", "product-showcases", "portfolio-layouts",
          "mobile-interactions", "page-transitions", "microinteractions", "accessible-animation",
        ])
        .default("scroll-driven-3d"),
      mode: ModeEnum,
      code: z.string().min(10),
      suitableIndustries: z.array(z.string()).optional(),
    },
    async ({ name, category, mode, code, suitableIndustries }) => {
      const res = await runDesignExperimentWithBrowser({
        store: getSharedKnowledgeStore(),
        patterns: getSharedPatternLibrary(),
        name,
        category: category as PatternCategory,
        mode,
        code,
        suitableIndustries,
      });
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "inspect_url_browser",
    "Inspect a permitted URL in headless Playwright across desktop (1440x900), tablet (768x1024), and mobile (390x844), capturing screenshots, overflow, tap targets, console errors, and WebGL metrics.",
    {
      url: z.string().url(),
      outputDir: z.string().default("experiments/url-inspection"),
    },
    async ({ url, outputDir }) => {
      const res = await runPlaywrightInspection({ url, outputDir, sandboxNetwork: false });
      return { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] };
    }
  );

  server.tool(
    "execute_learning_workflow",
    "Execute the persistent 12-step learning workflow. Requires task-specific prototypeHtml (if omitted, marks job awaiting_implementation instead of faking a generic prototype).",
    {
      command: z.string().min(5),
      liveFetch: z.boolean().default(false),
      autoApproveVerified: z.boolean().default(false),
      projectId: z.string().optional(),
      callerProjectId: z.string().optional(),
      prototypeHtml: z.string().optional(),
      patternCategory: z
        .enum([
          "hero-sections", "navigation-systems", "cinematic-preloaders", "editorial-layouts",
          "horizontal-scrolling", "scroll-driven-3d", "rotating-objects", "exploded-3d-views",
          "camera-fly-throughs", "shader-transitions", "image-distortion", "kinetic-typography",
          "interactive-galleries", "audio-interfaces", "product-showcases", "portfolio-layouts",
          "mobile-interactions", "page-transitions", "microinteractions", "accessible-animation",
        ])
        .optional(),
      expectedInteractions: z.array(z.enum(["scroll", "webgl", "reduced-motion", "keyboard"])).optional(),
      resumeJobId: z.string().optional(),
    },
    async ({ command, liveFetch, autoApproveVerified, projectId, callerProjectId, prototypeHtml, patternCategory, expectedInteractions, resumeJobId }) => {
      const effectiveCaller = boundProjectId ?? callerProjectId ?? null;
      const effectiveProject = projectId ?? boundProjectId ?? null;
      const job = await getSharedWorkflowEngine().executeLearningWorkflow({
        command,
        liveFetch,
        autoApproveVerified,
        projectId: effectiveProject,
        callerProjectId: effectiveCaller,
        prototypeHtml,
        patternCategory: patternCategory as PatternCategory | undefined,
        expectedInteractions,
        resumeJobId,
      });
      return { content: [{ type: "text", text: JSON.stringify(job, null, 2) }] };
    }
  );

  server.tool(
    "submit_research_and_experiment",
    "Host-assisted contract for Antigravity to submit verified research findings, visual observations, original prototype code, expected interactions, and provenance; validates in Playwright and persists only verified patterns.",
    {
      referenceUrl: z.string().url(),
      creativeConcept: z.string().min(5),
      visualObservations: z.string().min(5),
      transferablePrinciples: z.array(z.string()).min(1),
      licenseStatus: z.string().min(2),
      experimentName: z.string().min(2),
      patternCategory: z
        .enum([
          "hero-sections", "navigation-systems", "cinematic-preloaders", "editorial-layouts",
          "horizontal-scrolling", "scroll-driven-3d", "rotating-objects", "exploded-3d-views",
          "camera-fly-throughs", "shader-transitions", "image-distortion", "kinetic-typography",
          "interactive-galleries", "audio-interfaces", "product-showcases", "portfolio-layouts",
          "mobile-interactions", "page-transitions", "microinteractions", "accessible-animation",
        ]),
      mode: ModeEnum,
      prototypeHtml: z.string().min(40),
      expectedInteractions: z.array(z.enum(["scroll", "webgl", "reduced-motion", "keyboard"])).default([]),
      autoApproveIfVerified: z.boolean().default(false),
      projectId: z.string().optional(),
    },
    async (args) => {
      const store = getSharedKnowledgeStore();
      const exp = await runDesignExperimentWithBrowser({
        store,
        patterns: getSharedPatternLibrary(),
        name: args.experimentName,
        category: args.patternCategory as PatternCategory,
        mode: args.mode,
        code: args.prototypeHtml,
        expectedInteractions: args.expectedInteractions,
      });
      const prop = proposeKnowledgeUpdate(store, {
        action: "add",
        outcomeType: exp.passed ? "verified_outcome" : "failure",
        category: "pattern",
        epistemicType: args.projectId ? "project-specific" : "universal",
        title: `${args.experimentName}: ${args.creativeConcept}`,
        content: `Visual observations: ${args.visualObservations}. Principles: ${args.transferablePrinciples.join("; ")}. Pattern: ${exp.patternId}. Runtime verified: ${exp.runtimeVerified}.`,
        tags: [args.patternCategory, args.mode, "host-assisted-research"],
        sourceUrl: args.referenceUrl,
        provenance: exp.runtimeVerified ? "verified-browser-audit" : "host-submission-failed-runtime",
        license: args.licenseStatus,
        projectId: args.projectId ?? null,
        evidence: {
          referenceUrl: args.referenceUrl,
          failedCriteria: exp.failedCriteria,
          screenshots: exp.browserEvidence?.screenshotPaths ?? [],
        },
      });
      let reviewStatus = "pending_review";
      if (prop.acceptedForReview && prop.proposal && args.autoApproveIfVerified && exp.executed && exp.runtimeVerified && exp.passed) {
        const rev = reviewKnowledgeProposal(store, {
          proposalId: prop.proposal.id,
          decision: "approve",
          reviewer: "host-verified-gate",
        });
        reviewStatus = rev.status;
      }
      return {
        content: [{ type: "text", text: JSON.stringify({ experiment: exp, proposalId: prop.proposal?.id ?? null, reviewStatus }, null, 2) }],
      };
    }
  );

  server.tool(
    "get_workflow_job",
    "Retrieve persisted status, step logs, and execution results for a learning workflow job.",
    { jobId: z.string().min(3) },
    async ({ jobId }) => {
      const job = getSharedWorkflowEngine().getJob(jobId);
      return { content: [{ type: "text", text: JSON.stringify(job, null, 2) }] };
    }
  );

  server.tool(
    "cancel_workflow_job",
    "Cancel an active or pending learning workflow job.",
    { jobId: z.string().min(3) },
    async ({ jobId }) => {
      return { content: [{ type: "text", text: JSON.stringify({ cancelled: getSharedWorkflowEngine().cancelJob(jobId) }) }] };
    }
  );

  server.resource(
    "design-modes-catalog",
    "uiux://modes",
    {
      description: "Full JSON specification of all 4 Universal UI/UX design modes",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "uiux://modes",
          mimeType: "application/json",
          text: JSON.stringify(DESIGN_MODES, null, 2),
        },
      ],
    })
  );

  server.prompt(
    "design_brief",
    "Generate an opinionated UI/UX implementation brief for Web or Android using one of the 4 modes.",
    {
      mode: ModeEnum,
      platform: z.enum(["web", "android", "both"]),
      projectDescription: z.string(),
    },
    async ({ mode, platform, projectDescription }) => {
      const spec = DESIGN_MODES[mode as DesignModeId];
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Design and build a ${platform} UI for: "${projectDescription}".
Use ${spec.name} (${spec.id}).
Philosophy: ${spec.philosophy}
Enforce these anti-patterns:
${spec.antiPatterns.map((a) => `- ${a}`).join("\n")}
Call \`select_website_template\`, \`get_design_system\`, and \`generate_ui_scaffold\` first, then implement the full experience and verify it with \`audit_ui_code\`.`,
            },
          },
        ],
      };
    }
  );

  return server;
}
