import { z } from "zod";
import { DESIGN_MODES, DesignModeId, buildDesignSystemSpec } from "../modes.js";
import { generateScaffold } from "../scaffolds.js";
import { auditUiCode } from "../auditor.js";
import { evaluateUiLayered } from "../evaluation/layeredEvaluator.js";
import {
  generatePixazoAssetWithFallback,
  generateNativeBlendSnippet,
  buildChainedLtxVideoPlan,
  generateLtxVideo,
} from "../pixazo.js";
import { GENERATOR_LIMITS, buildPromoStoryboard, buildFfmpegCommands } from "../videoPipeline.js";
import { selectWebsiteTemplate } from "../templates.js";
import { checkWan2GpStatus, buildWan2GpVideoJobPlan } from "../wan2gp.js";
import {
  researchWebsites,
  inspectWebsiteDesign,
  discoverFreeTemplates,
  inspectLicensedRepository,
} from "../research/engine.js";
import { PatternCategory } from "../patterns/library.js";
import { runDesignExperiment, runDesignExperimentWithBrowser } from "../lab/experimentLab.js";
import { runPlaywrightInspection } from "../browser/playwrightLab.js";
import {
  proposeKnowledgeUpdate,
  reviewKnowledgeProposal,
  listProposals,
  runRetrievalBenchmark,
} from "../evolution/pipeline.js";
import { executeCommand, generateCreativeDirections } from "../commands/interpreter.js";
import { generateVideoStoryScript } from "../creative/domainIntelligence.js";
import { CognitiveMemoryEngine } from "../knowledge/cognitiveMemory.js";
import { searchMotionRecipes } from "../patterns/v4Recipes.js";
import { getAiProviderStatus, HostReasoningOrchestrator } from "../ai/orchestrator.js";
import { directCinematicExperience } from "../creative/cinematicEngine.js";
import { sanitizeUntrustedContent } from "../security/guard.js";
import {
  getSharedKnowledgeStore,
  getSharedPatternLibrary,
  getSharedPreferenceStore,
  getSharedWorkflowEngine,
} from "../serverFactory.js";

export type RequiredScope = "mcp:read" | "mcp:write" | "mcp:admin";

export interface ExecutionContext {
  transport: "mcp" | "rest";
  authType: "stdio" | "api-key" | "oauth2.1";
  actor: string;
  callerProjectId: string | null;
  scopes: string[];
}

export class PermissionDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermissionDeniedError";
  }
}

export class InputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputValidationError";
  }
}

export interface RegisteredToolDef {
  name: string;
  description: string;
  zodShape: z.ZodRawShape;
  requiredScope: RequiredScope;
  adminOnly?: boolean;
  rest?: {
    method: "GET" | "POST";
    path: string;
    operationId: string;
    summary: string;
  };
  handler: (args: any, ctx: ExecutionContext) => Promise<unknown> | unknown;
}

export const ModeEnum = z.enum(["anti-ai-slop", "cinematic-scroll", "spatial-bento", "interactive-3d"]);
const PatternCategoryEnum = z.enum([
  "hero-sections", "navigation-systems", "cinematic-preloaders", "editorial-layouts",
  "horizontal-scrolling", "scroll-driven-3d", "rotating-objects", "exploded-3d-views",
  "camera-fly-throughs", "shader-transitions", "image-distortion", "kinetic-typography",
  "interactive-galleries", "audio-interfaces", "product-showcases", "portfolio-layouts",
  "mobile-interactions", "page-transitions", "microinteractions", "accessible-animation",
]);

export const TOOL_REGISTRY: RegisteredToolDef[] = [
  // --- Core Design Modes & Templates ---
  {
    name: "list_design_modes",
    description: "List all 4 UI/UX design modes (Anti-AI-Slop, Cinematic Scroll, Spatial Bento, Interactive 3D Touch-Reveal) for Web and Android.",
    zodShape: {},
    requiredScope: "mcp:read",
    rest: { method: "GET", path: "/api/v2/modes", operationId: "listDesignModes", summary: "List all 4 UI/UX design modes" },
    handler: () =>
      Object.values(DESIGN_MODES).map((m) => ({
        id: m.id,
        name: m.name,
        tagline: m.tagline,
        references: m.references,
        idealFor: m.idealFor,
        keySurfaces: { background: m.surfaces.background, backgroundGradient: m.surfaces.backgroundGradient, defaultAccent: m.surfaces.defaultAccent },
      })),
  },
  {
    name: "get_design_system",
    description: "Generate a complete UI/UX design system specification (color tokens, typography, spacing, motion, Web/Android architecture, and anti-AI-slop rules).",
    zodShape: {
      mode: ModeEnum,
      platform: z.enum(["web", "android", "both"]).default("both"),
      brandName: z.string().optional(),
      accentColor: z.string().optional(),
      brandTone: z.string().optional(),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/design-system", operationId: "getDesignSystem", summary: "Generate UI/UX design system specification" },
    handler: (args) => buildDesignSystemSpec(args),
  },
  {
    name: "generate_ui_scaffold",
    description: "Generate production-ready starter code for Web (HTML/CSS/JS or React) or Android (Jetpack Compose / AGSL).",
    zodShape: {
      mode: ModeEnum,
      target: z.enum(["web-html", "web-react", "android-compose"]),
      brandName: z.string().optional(),
      accentColor: z.string().optional(),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/scaffold", operationId: "generateUiScaffold", summary: "Generate Web or Android Compose UI starter code" },
    handler: (args) => generateScaffold(args),
  },
  {
    name: "select_website_template",
    description: "Select the best free dynamic or standard static website template architecture, curated open-source sources, and anti-mistake rules.",
    zodShape: {
      prompt: z.string().min(3),
      websiteType: z.enum(["scroll-video-showcase", "saas-landing", "3d-interactive", "portfolio-agency", "ecommerce-product", "dashboard-app"]).optional(),
      dynamicPreference: z.enum(["free-dynamic", "standard-static", "auto"]).default("auto"),
      brandName: z.string().optional(),
      includeVideoSnippet: z.boolean().default(false),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/template", operationId: "selectWebsiteTemplate", summary: "Select best free dynamic or standard static template" },
    handler: (args) => selectWebsiteTemplate(args),
  },

  // --- Hybrid RAG & Project Profiles ---
  {
    name: "retrieve_design_knowledge",
    description: "Hybrid semantic + FTS5 keyword retrieval over versioned design knowledge with provenance, abstention, and strict project memory isolation.",
    zodShape: {
      query: z.string().min(2),
      topK: z.number().int().min(1).max(20).default(5),
      category: z.enum(["usability-principle", "visual-preference", "project-requirement", "pattern", "anti-pattern", "incident"]).optional(),
      epistemicType: z.enum(["universal", "contextual", "project-specific"]).optional(),
      projectId: z.string().optional(),
      minConfidence: z.number().min(0).max(1).default(0),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/knowledge/retrieve", operationId: "retrieveDesignKnowledge", summary: "Hybrid semantic + FTS5 knowledge retrieval" },
    handler: async (args, ctx) => {
      const store = getSharedKnowledgeStore();
      return store.retrieveHybridWithAbstentionAsync({
        ...args,
        projectId: args.projectId ?? ctx.callerProjectId ?? null,
        callerProjectId: ctx.callerProjectId,
      });
    },
  },
  {
    name: "get_embedding_status",
    description: "Report active embedding provider/model, fallback status, and stored vector model distribution in SQLite.",
    zodShape: {},
    requiredScope: "mcp:read",
    rest: { method: "GET", path: "/api/v2/knowledge/embeddings", operationId: "getEmbeddingStatus", summary: "Inspect active embedding model & stored vector distribution" },
    handler: () => getSharedKnowledgeStore().getEmbeddingStatus(),
  },
  {
    name: "upsert_project_profile",
    description: "Create or update an isolated project context profile (brand identity, creative direction, audience, accessibility constraints, performance budgets).",
    zodShape: {
      projectId: z.string().min(2),
      brandName: z.string().min(1),
      creativeDirection: z.string().min(3),
      audience: z.string().default("General web & mobile users"),
      accessibilityConstraints: z.array(z.string()).default(["WCAG 2.2 AA"]),
      performanceBudgets: z.object({ lcpMs: z.number().optional(), clsMax: z.number().optional(), minFps: z.number().optional(), maxBundleKb: z.number().optional() }).default({ lcpMs: 2500, clsMax: 0.1, minFps: 55 }),
      clientDecisions: z.array(z.string()).default([]),
    },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/projects/profile", operationId: "upsertProjectProfile", summary: "Create or update an isolated project context profile" },
    handler: (args, ctx) => {
      const store = getSharedKnowledgeStore();
      store.authorizeProjectAccess(args.projectId, ctx.callerProjectId);
      return store.upsertProjectProfile(args);
    },
  },
  {
    name: "run_retrieval_benchmark",
    description: "Run repeatable hybrid RAG retrieval benchmarks (Precision@K, Recall@K, MRR, latency).",
    zodShape: { topK: z.number().int().min(1).max(10).default(3) },
    requiredScope: "mcp:read",
    rest: { method: "GET", path: "/api/v2/knowledge/benchmark", operationId: "runRetrievalBenchmark", summary: "Run repeatable hybrid RAG retrieval benchmark" },
    handler: (args) => runRetrievalBenchmark(getSharedKnowledgeStore(), args.topK ?? 3),
  },
  {
    name: "export_knowledge_safe",
    description: "Export knowledge items with automatic secret redaction and strict project isolation.",
    zodShape: { projectId: z.string().optional() },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/knowledge/export", operationId: "exportKnowledgeSafe", summary: "Export knowledge with secret redaction & project isolation" },
    handler: (args, ctx) => {
      const store = getSharedKnowledgeStore();
      const targetProj = args.projectId ?? ctx.callerProjectId ?? null;
      return store.exportKnowledge(targetProj, ctx.callerProjectId);
    },
  },

  // --- Evaluation Intelligence ---
  {
    name: "evaluate_ui_layered",
    description: "Layered evaluation using HTML5 parse5 AST, PostCSS AST, Acorn JS AST, architecture, brand alignment, and optional verified browser telemetry.",
    zodShape: {
      code: z.string().min(5),
      mode: ModeEnum,
      platform: z.enum(["web", "android"]).default("web"),
      projectId: z.string().optional(),
      browserTelemetry: z.object({
        runtimeVerified: z.boolean().optional(),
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
      }).optional(),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/evaluate", operationId: "evaluateUiLayered", summary: "Run layered AST & runtime UI evaluation" },
    handler: (args, ctx) => {
      const store = getSharedKnowledgeStore();
      const targetProj = args.projectId ?? ctx.callerProjectId ?? null;
      const profile = targetProj ? store.getProjectProfile(targetProj, ctx.callerProjectId) : null;
      return evaluateUiLayered({ code: args.code, mode: args.mode, platform: args.platform, projectProfile: profile, browserTelemetry: args.browserTelemetry });
    },
  },
  {
    name: "audit_ui_code",
    description: "Backward-compatible UI code audit backed by the layered AST evaluator.",
    zodShape: { code: z.string().min(10), mode: ModeEnum, platform: z.enum(["web", "android"]) },
    requiredScope: "mcp:read",
    handler: (args) => auditUiCode(args),
  },

  // --- Autonomous Research & Licensed Templates ---
  {
    name: "research_websites",
    description: "Discover and safely fetch permitted inspiration, implementation docs, free templates, and component libraries across extensible providers.",
    zodShape: {
      query: z.string().min(2),
      category: z.enum(["creative-inspiration", "creative-implementation", "free-templates", "component-libraries"]).optional(),
      liveFetch: z.boolean().default(false),
      maxProviders: z.number().int().min(1).max(10).default(5),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/research", operationId: "researchWebsites", summary: "Research design inspiration & implementation providers" },
    handler: (args) => researchWebsites(args),
  },
  {
    name: "inspect_website_design",
    description: "Extract observed HTML5/CSS AST facts and design ideology from a permitted URL or HTML snippet.",
    zodShape: { url: z.string().url().optional(), html: z.string().optional() },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/research/inspect", operationId: "inspectWebsiteDesign", summary: "Extract DOM/CSS facts & ideology from URL or HTML" },
    handler: (args) => inspectWebsiteDesign(args),
  },
  {
    name: "discover_free_templates",
    description: "Discover free, permissively licensed website templates with verified SPDX license and architectural analysis.",
    zodShape: { category: z.string().optional(), limit: z.number().int().min(1).max(10).default(5), liveVerify: z.boolean().default(false) },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/templates/discover", operationId: "discoverFreeTemplates", summary: "Discover free permissively licensed templates" },
    handler: (args) => discoverFreeTemplates(args),
  },
  {
    name: "inspect_licensed_repository",
    description: "Verify a GitHub repository's SPDX license, author, reuse restrictions, and attribution requirements.",
    zodShape: { repoOrUrl: z.string().min(3) },
    requiredScope: "mcp:read",
    handler: (args) => inspectLicensedRepository(args.repoOrUrl),
  },

  // --- Pattern Library, Preferences & Synthesis ---
  {
    name: "retrieve_implementation_patterns",
    description: "Search the persistent SQLite library of tested creative implementation patterns by query, category, and industry.",
    zodShape: { query: z.string().optional(), category: PatternCategoryEnum.optional(), industry: z.string().optional(), limit: z.number().int().min(1).max(20).default(6), includeUnverified: z.boolean().default(false) },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/patterns/retrieve", operationId: "retrieveImplementationPatterns", summary: "Retrieve verified implementation patterns" },
    handler: (args) => getSharedPatternLibrary().searchPatterns(args),
  },
  {
    name: "update_user_preferences",
    description: "Persistently store, edit, enable/disable, or remove global or project-scoped user design preferences.",
    zodShape: {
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
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/preferences", operationId: "updateUserPreferences", summary: "Set, toggle, or remove user design preferences" },
    handler: (args, ctx) => {
      const prefs = getSharedPreferenceStore();
      if (args.scope === "project" && args.projectId) {
        getSharedKnowledgeStore().authorizeProjectAccess(args.projectId, ctx.callerProjectId);
      }
      if (args.action === "toggle" && args.id) return { updated: prefs.togglePreference(args.id, args.enabled) };
      if (args.action === "remove" && args.id) return { removed: prefs.removePreference(args.id) };
      if (!args.key || !args.value) throw new InputValidationError("key and value are required when action is 'set'.");
      return prefs.setPreference({ ...args, projectId: args.projectId ?? ctx.callerProjectId });
    },
  },
  {
    name: "list_user_preferences",
    description: "Inspect persisted user preferences and how they resolve contextually for an industry/project.",
    zodShape: { industry: z.string().default("general"), projectId: z.string().optional() },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/preferences/resolve", operationId: "listUserPreferences", summary: "Resolve contextual user preferences" },
    handler: (args, ctx) => {
      const targetProj = args.projectId ?? ctx.callerProjectId ?? null;
      getSharedKnowledgeStore().authorizeProjectAccess(targetProj, ctx.callerProjectId);
      return getSharedPreferenceStore().resolveForContext(args.industry, targetProj);
    },
  },
  {
    name: "generate_creative_directions",
    description: "Synthesize 3 distinct, non-repetitive creative directions using RAG knowledge, patterns, and contextual preferences.",
    zodShape: { brief: z.string().min(5), industry: z.string().min(2), audience: z.string().default("General web & mobile users"), projectId: z.string().optional() },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/synthesize/directions", operationId: "generateCreativeDirections", summary: "Generate 3 context-aware creative directions" },
    handler: (args, ctx) => {
      const targetProj = args.projectId ?? ctx.callerProjectId ?? null;
      getSharedKnowledgeStore().authorizeProjectAccess(targetProj, ctx.callerProjectId);
      return generateCreativeDirections({ ...args, projectId: targetProj, store: getSharedKnowledgeStore(), patterns: getSharedPatternLibrary(), prefs: getSharedPreferenceStore() });
    },
  },

  // --- Learning Workflows, Experiments & Evolution ---
  {
    name: "interpret_and_execute_command",
    description: "Interpret a natural-language learning, research, evaluation, or synthesis command and run supported tools.",
    zodShape: { command: z.string().min(4), liveFetch: z.boolean().default(false) },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/command", operationId: "interpretAndExecuteCommand", summary: "Interpret and execute NL design command" },
    handler: (args) => executeCommand({ ...args, store: getSharedKnowledgeStore(), patterns: getSharedPatternLibrary(), prefs: getSharedPreferenceStore() }),
  },
  {
    name: "execute_learning_workflow",
    description: "Execute the persistent 12-step learning workflow. Requires task-specific prototypeHtml (returns awaiting_implementation if omitted).",
    zodShape: {
      command: z.string().min(5),
      liveFetch: z.boolean().default(false),
      autoApproveVerified: z.boolean().default(false),
      projectId: z.string().optional(),
      prototypeHtml: z.string().optional(),
      patternCategory: PatternCategoryEnum.optional(),
      expectedInteractions: z.array(z.enum(["scroll", "webgl", "reduced-motion", "keyboard"])).optional(),
      resumeJobId: z.string().optional(),
    },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/workflows/execute", operationId: "executeLearningWorkflow", summary: "Run or resume 12-step persistent learning workflow" },
    handler: (args, ctx) =>
      getSharedWorkflowEngine().executeLearningWorkflow({
        ...args,
        projectId: args.projectId ?? ctx.callerProjectId ?? null,
        callerProjectId: ctx.callerProjectId,
        patternCategory: args.patternCategory as PatternCategory | undefined,
      }),
  },
  {
    name: "get_workflow_job",
    description: "Retrieve persisted status, step logs, and execution results for a learning workflow job.",
    zodShape: { jobId: z.string().min(3) },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/workflows/status", operationId: "getWorkflowJob", summary: "Get workflow job status and logs" },
    handler: (args, ctx) => getSharedWorkflowEngine().getJob(args.jobId, ctx.callerProjectId),
  },
  {
    name: "cancel_workflow_job",
    description: "Cancel an active or awaiting learning workflow job.",
    zodShape: { jobId: z.string().min(3) },
    requiredScope: "mcp:write",
    handler: (args, ctx) => ({ cancelled: getSharedWorkflowEngine().cancelJob(args.jobId, ctx.callerProjectId) }),
  },
  {
    name: "submit_research_and_experiment",
    description: "Host-assisted contract to submit verified research, visual observations, and prototype code for Playwright validation and persistence.",
    zodShape: {
      referenceUrl: z.string().url(),
      creativeConcept: z.string().min(5),
      visualObservations: z.string().min(5),
      transferablePrinciples: z.array(z.string()).min(1),
      licenseStatus: z.string().min(2),
      experimentName: z.string().min(2),
      patternCategory: PatternCategoryEnum,
      mode: ModeEnum,
      prototypeHtml: z.string().min(40),
      expectedInteractions: z.array(z.enum(["scroll", "webgl", "reduced-motion", "keyboard"])).default([]),
      autoApproveIfVerified: z.boolean().default(false),
      projectId: z.string().optional(),
    },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/research/submit", operationId: "submitResearchAndExperiment", summary: "Submit host research & prototype for browser verification" },
    handler: async (args, ctx) => {
      const store = getSharedKnowledgeStore();
      const targetProj = args.projectId ?? ctx.callerProjectId ?? null;
      store.authorizeProjectAccess(targetProj, ctx.callerProjectId);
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
        epistemicType: targetProj ? "project-specific" : "universal",
        title: `${args.experimentName}: ${args.creativeConcept}`,
        content: `Visual observations: ${args.visualObservations}. Principles: ${args.transferablePrinciples.join("; ")}. Pattern: ${exp.patternId}. Runtime verified: ${exp.runtimeVerified}.`,
        tags: [args.patternCategory, args.mode, "host-assisted-research"],
        sourceUrl: args.referenceUrl,
        provenance: exp.runtimeVerified ? "verified-browser-audit" : "host-submission-failed-runtime",
        license: args.licenseStatus,
        projectId: targetProj,
        evidence: { referenceUrl: args.referenceUrl, failedCriteria: exp.failedCriteria, screenshots: exp.browserEvidence?.screenshotPaths ?? [] },
      });
      let reviewStatus = "pending_review";
      if (prop.acceptedForReview && prop.proposal && args.autoApproveIfVerified && exp.executed && exp.runtimeVerified && exp.passed) {
        reviewStatus = reviewKnowledgeProposal(store, { proposalId: prop.proposal.id, decision: "approve", reviewer: ctx.actor }).status;
      }
      return { experiment: exp, proposalId: prop.proposal?.id ?? null, reviewStatus };
    },
  },
  {
    name: "run_design_experiment",
    description: "Run static sandboxed validation on a prototype experiment.",
    zodShape: { name: z.string().min(2), category: PatternCategoryEnum.default("scroll-driven-3d"), mode: ModeEnum, code: z.string().min(10), suitableIndustries: z.array(z.string()).optional() },
    requiredScope: "mcp:write",
    handler: (args) => runDesignExperiment({ store: getSharedKnowledgeStore(), patterns: getSharedPatternLibrary(), ...args }),
  },
  {
    name: "run_playwright_experiment",
    description: "Execute a prototype inside a network-sandboxed Playwright browser across 1440x900, 768x1024, and 390x844 viewports.",
    zodShape: { name: z.string().min(2), category: PatternCategoryEnum.default("scroll-driven-3d"), mode: ModeEnum, code: z.string().min(10), suitableIndustries: z.array(z.string()).optional(), expectedInteractions: z.array(z.enum(["scroll", "webgl", "reduced-motion", "keyboard"])).optional() },
    requiredScope: "mcp:write",
    handler: (args) => runDesignExperimentWithBrowser({ store: getSharedKnowledgeStore(), patterns: getSharedPatternLibrary(), ...args }),
  },
  {
    name: "inspect_url_browser",
    description: "Inspect a permitted URL in headless Playwright across desktop, tablet, and mobile viewports.",
    zodShape: { url: z.string().url(), outputDir: z.string().default("experiments/url-inspection") },
    requiredScope: "mcp:read",
    handler: (args) => runPlaywrightInspection({ url: args.url, outputDir: args.outputDir, sandboxNetwork: false }),
  },
  {
    name: "propose_knowledge_update",
    description: "Submit a design decision, rejected pattern, or verified outcome into the human-gated evolution queue.",
    zodShape: {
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
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/proposals/propose", operationId: "proposeKnowledgeUpdate", summary: "Propose new knowledge update for human review" },
    handler: (args, ctx) => {
      const targetProj = args.projectId ?? ctx.callerProjectId ?? null;
      getSharedKnowledgeStore().authorizeProjectAccess(targetProj, ctx.callerProjectId);
      return proposeKnowledgeUpdate(getSharedKnowledgeStore(), { ...args, projectId: targetProj });
    },
  },
  {
    name: "list_knowledge_proposals",
    description: "List knowledge evolution proposals filtered by status.",
    zodShape: { status: z.enum(["pending_review", "approved", "rejected"]).optional() },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/proposals/list", operationId: "listKnowledgeProposals", summary: "List knowledge evolution proposals" },
    handler: (args) => listProposals(getSharedKnowledgeStore(), args.status),
  },
  {
    name: "create_learning_goal",
    description: "Record a persistent learning goal targeting a specific design or engineering capability.",
    zodShape: { goal: z.string().min(5), targetCapability: z.string().min(3) },
    requiredScope: "mcp:write",
    handler: (args) => getSharedPreferenceStore().createLearningGoal(args.goal, args.targetCapability),
  },

  // --- Restricted Admin Operations (mcp:admin required) ---
  {
    name: "review_knowledge_proposal",
    description: "Admin gate: approve (with pre-change snapshot) or reject a pending knowledge proposal.",
    zodShape: { proposalId: z.string().min(3), decision: z.enum(["approve", "reject"]), reviewer: z.string().min(2), notes: z.string().optional() },
    requiredScope: "mcp:admin",
    adminOnly: true,
    rest: { method: "POST", path: "/api/v2/proposals/review", operationId: "reviewKnowledgeProposal", summary: "Admin: Approve or reject knowledge proposal" },
    handler: (args) => reviewKnowledgeProposal(getSharedKnowledgeStore(), args),
  },
  {
    name: "rollback_knowledge_version",
    description: "Admin gate: roll back the knowledge base to a prior versioned snapshot.",
    zodShape: { snapshotVersion: z.number().int().min(1), actor: z.string().default("human-reviewer") },
    requiredScope: "mcp:admin",
    adminOnly: true,
    rest: { method: "POST", path: "/api/v2/knowledge/rollback", operationId: "rollbackKnowledgeVersion", summary: "Admin: Roll back knowledge DB to snapshot" },
    handler: (args) => getSharedKnowledgeStore().rollbackToSnapshot(args.snapshotVersion, args.actor),
  },
  {
    name: "reindex_embeddings",
    description: "Admin gate: recompute stored knowledge embeddings using the active embedding provider.",
    zodShape: {},
    requiredScope: "mcp:admin",
    adminOnly: true,
    rest: { method: "POST", path: "/api/v2/knowledge/reindex", operationId: "reindexEmbeddings", summary: "Admin: Reindex stored knowledge embeddings" },
    handler: () => getSharedKnowledgeStore().reindexEmbeddings(),
  },
  {
    name: "get_knowledge_audit_logs",
    description: "Admin/audit: retrieve immutable audit log entries.",
    zodShape: { limit: z.number().int().min(1).max(200).default(30) },
    requiredScope: "mcp:admin",
    adminOnly: true,
    rest: { method: "POST", path: "/api/v2/audit/logs", operationId: "getKnowledgeAuditLogs", summary: "Admin: Retrieve immutable audit logs" },
    handler: (args, ctx) => getSharedKnowledgeStore().getAuditLogs(args.limit, ctx.callerProjectId),
  },

  {
    name: "retrieve_motion_recipes",
    description: "Retrieve complete, runnable, MIT-licensed motion engineering recipes (scroll-controlled 3D camera fly-through, GLSL UV displacement shader transition, draggable rotating vinyl discography) with mobile and accessibility fallbacks.",
    zodShape: {
      query: z.string().min(2).describe("Technique or interaction, e.g. 'camera fly-through', 'shader transition', 'rotating vinyl discography'"),
      limit: z.number().int().min(1).max(10).default(5),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/recipes/retrieve", operationId: "retrieveMotionRecipes", summary: "Retrieve runnable WebGL, shader, and motion recipes" },
    handler: (args) => ({ recipes: searchMotionRecipes(args.query, args.limit) }),
  },
  {
    name: "get_ai_orchestrator_status",
    description: "Report AI reasoning providers, capabilities, zero-additional-cost host-assisted default mode, and whether optional external APIs are configured (never exposes secrets).",
    zodShape: {},
    requiredScope: "mcp:read",
    rest: { method: "GET", path: "/api/v2/ai/status", operationId: "getAiOrchestratorStatus", summary: "Get provider-independent AI orchestrator capability matrix" },
    handler: () => getAiProviderStatus(),
  },
  {
    name: "create_host_reasoning_task",
    description: "Delegate a structured reasoning, visual analysis, or creative direction task to the host AI agent (ChatGPT, Antigravity, or Claude) with retrieved knowledge IDs, available motion recipes, and validation criteria.",
    zodShape: {
      objective: z.string().min(5),
      taskType: z.enum(["creative-direction", "visual-analysis", "recipe-generation", "research-synthesis", "self-correction"]),
      projectId: z.string().optional(),
      expectedOutput: z.string().optional(),
    },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/ai/tasks", operationId: "createHostReasoningTask", summary: "Create a structured host-assisted AI reasoning task" },
    handler: (args, ctx) => new HostReasoningOrchestrator(getSharedKnowledgeStore()).createTask({ ...args, projectId: args.projectId ?? ctx.callerProjectId ?? null }),
  },
  {
    name: "get_host_reasoning_task",
    description: "Retrieve a host reasoning task by ID including its retrieved knowledge IDs, available recipes, validation criteria, status, and submitted result (project-isolated).",
    zodShape: { taskId: z.string().min(4) },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/ai/tasks/get", operationId: "getHostReasoningTask", summary: "Retrieve host reasoning task and submitted result by ID" },
    handler: (args, ctx) => new HostReasoningOrchestrator(getSharedKnowledgeStore()).getTask(args.taskId, ctx.callerProjectId),
  },
  {
    name: "submit_host_reasoning_result",
    description: "Submit structured output from the host AI agent for a pending reasoning task (stored as submitted_unverified — never auto-promoted to trusted knowledge).",
    zodShape: {
      taskId: z.string().min(4),
      submittedBy: z.string().min(2).default("host-agent"),
      result: z.record(z.string(), z.unknown()),
    },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/ai/tasks/submit", operationId: "submitHostReasoningResult", summary: "Submit host AI reasoning output (stored as unverified)" },
    handler: (args, ctx) => new HostReasoningOrchestrator(getSharedKnowledgeStore()).submitResult({ ...args, callerProjectId: ctx.callerProjectId }),
  },
  {
    name: "direct_cinematic_experience",
    description: "Generate a V5.1 world-building bible, justified rendering technology decision (semantic HTML/CSS vs Canvas 2D vs image-sequence vs video-assisted vs Three.js/WebGL), scene-first cinematic storyboard, and structured asset manifest.",
    zodShape: {
      brief: z.string().min(5).describe("Client brief describing the experience and desired interactions"),
      brandName: z.string().optional(),
      ideology: z.string().optional(),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/cinematic/direct", operationId: "directCinematicExperience", summary: "World-building, rendering decision, storyboard, and asset manifest" },
    handler: (args) => directCinematicExperience(args),
  },
  // --- Video Pipeline, Pixazo & Security Helpers ---
  {
    name: "detect_knowledge_gaps",
    description: "Estimate domain coverage, check relevant negative memories, and decide whether to answer from existing knowledge, conduct research, or run an experiment before generating recommendations.",
    zodShape: {
      brief: z.string().min(5).describe("Project brief or design request"),
      projectId: z.string().optional(),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/memory/gaps", operationId: "detectKnowledgeGaps", summary: "Detect knowledge gaps and negative memory reminders for a brief" },
    handler: (args, ctx) => new CognitiveMemoryEngine(getSharedKnowledgeStore()).detectKnowledgeGaps(args.brief, args.projectId ?? ctx.callerProjectId ?? null),
  },
  {
    name: "record_project_reflection",
    description: "Record a structured postmortem reflection into episodic memory (and negative memory if a failure occurred) without auto-promoting unverified lessons into trusted semantic knowledge.",
    zodShape: {
      projectId: z.string().optional(),
      requested: z.string().min(3),
      approach: z.string().min(3),
      worked: z.string().min(3),
      failed: z.string().optional(),
      evidence: z.string().min(3),
      isGeneralizable: z.boolean().default(false),
    },
    requiredScope: "mcp:write",
    rest: { method: "POST", path: "/api/v2/memory/reflect", operationId: "recordProjectReflection", summary: "Record structured episodic/negative memory reflection" },
    handler: (args, ctx) => new CognitiveMemoryEngine(getSharedKnowledgeStore()).recordReflection({ ...args, projectId: args.projectId ?? ctx.callerProjectId ?? null }),
  },
  {
    name: "get_learning_maturity_metrics",
    description: "Return measurable cognitive memory counts across semantic, episodic, procedural, preference, and negative layers, plus Supabase persistence status.",
    zodShape: {},
    requiredScope: "mcp:read",
    rest: { method: "GET", path: "/api/v2/memory/metrics", operationId: "getLearningMaturityMetrics", summary: "Get cognitive memory layer counts and learning maturity metrics" },
    handler: () => new CognitiveMemoryEngine(getSharedKnowledgeStore()).getMaturityMetrics(),
  },
  {
    name: "generate_video_story_script",
    description: "Auto-detect the project domain (voice artist, gym/fitness, motorcycle/bike, physical product, SaaS, music artist, healthcare, editorial portfolio) and generate a tailored visual design direction plus a scene-by-scene video story script with camera moves, scroll-stop titles, narration, audio cues, and continuity rules.",
    zodShape: {
      brief: z.string().min(5).describe("What the website or product promo video is about"),
      brandName: z.string().optional().describe("Brand, artist, or product name"),
      domain: z.enum(["voice-artist", "gym-fitness", "motorcycle-bike", "physical-product", "saas-tech", "music-artist", "healthcare-trust", "editorial-portfolio"]).optional(),
      totalDurationSec: z.number().int().min(8).max(120).optional(),
      targetRatios: z.array(z.string()).default(["16:9", "9:16"]),
      tone: z.string().optional().describe("Optional tone override (e.g. warm, cinematic, bold, minimal)"),
      verifiedFacts: z.array(z.string()).optional().describe("Verified product/brand facts to weave into narration without fabricating claims"),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/video/story-script", operationId: "generateVideoStoryScript", summary: "Auto-detect domain and generate tailored design direction + video story script" },
    handler: (args) => generateVideoStoryScript(args),
  },
  {
    name: "tool_limits_lookup",
    description: "Return verified free/paid limits for AI video/image generators before starting generation.",
    zodShape: { toolName: z.enum(["all", "gemini-veo", "google-flow", "ltx-video-pixazo", "videoexpander-ai", "magic-hour", "pixverse"]).default("all") },
    requiredScope: "mcp:read",
    rest: { method: "GET", path: "/api/v2/limits", operationId: "lookupToolLimits", summary: "Get verified AI generator free/paid limits" },
    handler: (args) => (args.toolName === "all" || !args.toolName ? Object.values(GENERATOR_LIMITS) : GENERATOR_LIMITS[args.toolName]),
  },
  {
    name: "plan_promo_storyboard",
    description: "Build a keyframe-first, multi-ratio (16:9 + 9:16) promo video storyboard with a strict product Consistency Sheet.",
    zodShape: {
      productName: z.string().min(2),
      exactModel: z.string().min(2),
      targetRatios: z.array(z.string()).default(["16:9", "9:16"]),
      fixedProductFacts: z.array(z.string()).min(1),
      allowTextOnVideo: z.boolean().default(false),
      strictestClipMaxSec: z.number().min(2).max(15).default(5),
      shots: z.array(z.object({ name: z.string(), durationSec: z.number().min(1).max(30), cameraMove: z.string(), productDetail: z.string(), scrollStopTitle: z.string(), scrollStopSubtitle: z.string().optional() })).min(1),
    },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/storyboard", operationId: "planPromoStoryboard", summary: "Build multi-ratio promo video storyboard" },
    handler: (args) => buildPromoStoryboard(args),
  },
  {
    name: "build_ffmpeg_pipeline",
    description: "Generate phone-compatible ffmpeg/ffprobe commands enforcing yuv420p, H.264 Main, -g 24, and +faststart.",
    zodShape: { operation: z.enum(["stitch_xfade", "blur_fill_916", "extract_frame", "probe_video"]), inputs: z.array(z.string()).min(1), output: z.string().optional(), xfadeDurationSec: z.number().optional(), clipDurationSec: z.number().optional(), timestampSec: z.number().optional() },
    requiredScope: "mcp:read",
    rest: { method: "POST", path: "/api/v2/ffmpeg", operationId: "buildFfmpegPipeline", summary: "Generate phone-safe ffmpeg commands" },
    handler: (args) => buildFfmpegCommands(args),
  },
  {
    name: "generate_native_ai_asset",
    description: "Generate a photorealistic asset via Pixazo Free Tier API with automatic fallback and native blending code.",
    zodShape: { subject: z.string().min(3), mode: ModeEnum, preferredModel: z.enum(["flux-1-schnell", "sdxl-turbo", "sd-1-5"]).optional(), width: z.number().int().min(256).max(1024).default(1024).optional(), height: z.number().int().min(256).max(1024).default(1024).optional() },
    requiredScope: "mcp:write",
    handler: (args) => generatePixazoAssetWithFallback(args),
  },
  {
    name: "blend_ai_asset",
    description: "Generate Web CSS/HTML and Android Compose edge-feathering + surface-blending code.",
    zodShape: { imageUrl: z.string().url(), mode: ModeEnum, altText: z.string().default("Editorial visual") },
    requiredScope: "mcp:read",
    handler: (args) => generateNativeBlendSnippet(args),
  },
  {
    name: "plan_chained_ltx_video",
    description: "Plan a multi-segment (>5s) LTX-Video sequence chaining final frames via ffmpeg.",
    zodShape: { prompts: z.array(z.string().min(3)).min(2).max(8), mode: ModeEnum },
    requiredScope: "mcp:read",
    handler: (args) => buildChainedLtxVideoPlan(args),
  },
  {
    name: "generate_ltx_video",
    description: "Generate a 5-second video using Pixazo LTX Video 2.5 (Free).",
    zodShape: { subject: z.string().min(3), mode: ModeEnum },
    requiredScope: "mcp:write",
    handler: (args) => generateLtxVideo(args),
  },
  {
    name: "sanitize_external_reference",
    description: "Wrap untrusted external website content and strip secrets/prompt-injection directives.",
    zodShape: { rawContent: z.string().min(1), sourceUrl: z.string().optional() },
    requiredScope: "mcp:read",
    handler: (args) => sanitizeUntrustedContent(args.rawContent, args.sourceUrl),
  },
  {
    name: "wan2gp_status",
    description: "Check whether the connected Google Colab Wan2GP Gradio endpoint is online.",
    zodShape: { gradioUrl: z.string().url().optional() },
    requiredScope: "mcp:read",
    handler: (args) => checkWan2GpStatus(args.gradioUrl),
  },
  {
    name: "plan_wan2gp_job",
    description: "Prepare a T4-safe Wan2GP Profile 5 video generation job spec.",
    zodShape: { prompt: z.string().min(5), negativePrompt: z.string().optional(), imagePath: z.string().optional(), aspectRatio: z.enum(["16:9", "9:16"]).default("16:9"), gradioUrl: z.string().url().optional() },
    requiredScope: "mcp:write",
    handler: (args) => buildWan2GpVideoJobPlan({ ...args, overrideUrl: args.gradioUrl }),
  },
];

export function getToolByName(name: string): RegisteredToolDef | undefined {
  return TOOL_REGISTRY.find((t) => t.name === name);
}

export function getToolByRestRoute(method: string, pathname: string): RegisteredToolDef | undefined {
  return TOOL_REGISTRY.find((t) => t.rest && t.rest.method === method && t.rest.path === pathname);
}

export async function executeRegisteredTool(
  def: RegisteredToolDef,
  rawArgs: unknown,
  ctx: ExecutionContext
): Promise<unknown> {
  // 1. Permission & Admin enforcement
  if (def.adminOnly && ctx.authType === "oauth2.1" && !ctx.scopes.includes("mcp:admin")) {
    throw new PermissionDeniedError(`Operation "${def.name}" requires administrator scope "mcp:admin".`);
  }
  if (ctx.authType !== "stdio" && !ctx.scopes.includes(def.requiredScope) && !ctx.scopes.includes("mcp:admin")) {
    throw new PermissionDeniedError(`Missing required scope "${def.requiredScope}" for "${def.name}".`);
  }

  // 2. Strict Zod schema validation
  const schema = z.object(def.zodShape);
  const parsed = schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    throw new InputValidationError(`Invalid arguments for "${def.name}": ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  }

  // 3. Audit invocation
  getSharedKnowledgeStore().logAudit("tool_invoked", ctx.actor, ctx.callerProjectId, {
    tool: def.name,
    transport: ctx.transport,
    authType: ctx.authType,
  });

  // 4. Execute shared underlying intelligence handler
  return def.handler(parsed.data, ctx);
}

export function buildOpenApiFromRegistry(baseUrl: string) {
  const paths: Record<string, any> = {};

  for (const tool of TOOL_REGISTRY) {
    if (!tool.rest) continue;
    const methodKey = tool.rest.method.toLowerCase();
    const jsonSchema = z.toJSONSchema(z.object(tool.zodShape));
    delete (jsonSchema as any).$schema;

    const op: Record<string, any> = {
      operationId: tool.rest.operationId,
      summary: tool.rest.summary,
      description: `${tool.description}${tool.adminOnly ? " (Requires mcp:admin or API-Key administrator access.)" : ""}`,
      security: [
        { OAuth2PKCE: [tool.requiredScope] },
        { BearerAuth: [] },
        { ApiKeyAuth: [] },
      ],
      responses: {
        "200": { description: "Successful operation result" },
        "400": { description: "Validation error" },
        "401": { description: "Unauthorized" },
        "403": { description: "Forbidden (insufficient scope or project isolation)" },
      },
    };

    if (tool.rest.method === "POST") {
      op.requestBody = {
        required: true,
        content: {
          "application/json": { schema: jsonSchema },
        },
      };
    }

    paths[tool.rest.path] = { ...(paths[tool.rest.path] || {}), [methodKey]: op };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "Universal UI/UX MCP — Unified Design Intelligence API",
      version: "2.5.0",
      description: "Auto-generated from the shared MCP + REST tool registry. Supports OAuth 2.1 (PKCE S256) and API-Key/Bearer authentication.",
    },
    servers: [{ url: baseUrl }],
    components: {
      securitySchemes: {
        OAuth2PKCE: {
          type: "oauth2",
          description: "OAuth 2.1 Authorization Code flow with PKCE S256",
          flows: {
            authorizationCode: {
              authorizationUrl: `${baseUrl}/oauth/authorize`,
              tokenUrl: `${baseUrl}/oauth/token`,
              refreshUrl: `${baseUrl}/oauth/token`,
              scopes: {
                "mcp:read": "Read design knowledge, templates, patterns, evaluations, and research",
                "mcp:write": "Create project profiles, run workflows/experiments, and propose updates",
                "mcp:admin": "Approve/reject proposals, rollback snapshots, reindex embeddings, and view audit logs",
              },
            },
          },
        },
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "OAuth 2.1 access token or static MCP_AUTH_TOKEN",
        },
        ApiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "X-API-Key",
          description: "Administrator API key (MCP_AUTH_TOKEN)",
        },
      },
    },
    paths,
  };
}
