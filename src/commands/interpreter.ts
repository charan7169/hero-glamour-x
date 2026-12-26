import { KnowledgeStore } from "../knowledge/store.js";
import { PatternLibrary } from "../patterns/library.js";
import { UserPreferenceStore } from "../preferences/store.js";
import { researchWebsites, discoverFreeTemplates, inspectWebsiteDesign } from "../research/engine.js";

export interface InterpretedCommand {
  rawCommand: string;
  intent:
    | "research-and-learn"
    | "template-study"
    | "url-inspection"
    | "preference-update"
    | "capability-evolution"
    | "website-synthesis"
    | "evaluation-upgrade";
  taskCategory: string;
  learningObjective: string;
  requiredSources: string[];
  existingKnowledgeIds: string[];
  knowledgeGaps: string[];
  requiredTools: string[];
  executionBudget: { maxWebRequests: number; maxExperiments: number };
  validationCriteria: string[];
  expectedDeliverables: string[];
  approvalLevel: "auto-knowledge-only" | "human-approval-required-for-code";
}

export function interpretCommand(command: string, store: KnowledgeStore): InterpretedCommand {
  const lower = command.toLowerCase();
  const existing = store.retrieveHybrid({ query: command, topK: 4 });
  const existingKnowledgeIds = existing.map((h) => h.item.id);
  const knowledgeGaps: string[] = [];
  if (existing.length === 0 || existing[0].semanticScore < 0.25) {
    knowledgeGaps.push(`Low semantic coverage for "${command}" — external research recommended.`);
  }

  let intent: InterpretedCommand["intent"] = "research-and-learn";
  let requiredSources = ["Awwwards", "Codrops", "MDN Web Docs"];
  let requiredTools = ["research_websites", "retrieve_design_knowledge", "propose_knowledge_update"];
  let approvalLevel: InterpretedCommand["approvalLevel"] = "auto-knowledge-only";

  if (/template|portfolio|cruip|html5\s*up|astro/i.test(lower)) {
    intent = "template-study";
    requiredSources = ["HTML5 UP", "Astro Themes", "Start Bootstrap", "Cruip", "GitHub Open Source"];
    requiredTools = ["discover_free_templates", "inspect_licensed_repository", "retrieve_implementation_patterns"];
  } else if (/https?:\/\//i.test(command) || /study this url/i.test(lower)) {
    intent = "url-inspection";
    requiredSources = ["Target URL (SSRF-safe fetch + DOM/CSS AST)"];
    requiredTools = ["inspect_website_design", "sanitize_external_reference", "propose_knowledge_update"];
  } else if (/remember my|preference/i.test(lower)) {
    intent = "preference-update";
    requiredSources = ["User Preference Store"];
    requiredTools = ["update_user_preferences"];
  } else if (/improve your|develop a new mcp|capability|evaluation system/i.test(lower)) {
    intent = /evaluation/i.test(lower) ? "evaluation-upgrade" : "capability-evolution";
    requiredSources = ["Baseline Evaluator", "MDN / WebGL / W3C Docs", "Experiment Lab"];
    requiredTools = ["evaluate_ui_layered", "run_design_experiment", "propose_knowledge_update", "review_knowledge_proposal"];
    approvalLevel = "human-approval-required-for-code";
  } else if (/build a website|create a .*website/i.test(lower)) {
    intent = "website-synthesis";
    requiredSources = ["Knowledge Store", "Pattern Library", "User Preferences", "Template Catalog"];
    requiredTools = ["generate_creative_directions", "select_website_template", "generate_ui_scaffold", "evaluate_ui_layered"];
  }

  return {
    rawCommand: command,
    intent,
    taskCategory: intent,
    learningObjective: `Execute structured ${intent} workflow for: ${command}`,
    requiredSources,
    existingKnowledgeIds,
    knowledgeGaps,
    requiredTools,
    executionBudget: { maxWebRequests: 5, maxExperiments: 2 },
    validationCriteria: [
      "Verify source provenance & permissive licensing before storing implementation patterns.",
      "Isolate project-specific decisions from universal usability principles.",
      "Run layered AST/runtime validation on any generated code or experiment.",
    ],
    expectedDeliverables: ["Structured knowledge hits / research findings", "Validated implementation guidance"],
    approvalLevel,
  };
}

export async function executeCommand(params: {
  command: string;
  store: KnowledgeStore;
  patterns: PatternLibrary;
  prefs: UserPreferenceStore;
  liveFetch?: boolean;
}) {
  const plan = interpretCommand(params.command, params.store);
  let executionResult: unknown;

  if (plan.intent === "template-study") {
    executionResult = await discoverFreeTemplates({ category: "portfolio", limit: 5, liveVerify: Boolean(params.liveFetch) });
  } else if (plan.intent === "url-inspection") {
    const urlMatch = params.command.match(/https?:\/\/[^\s]+/i);
    executionResult = urlMatch
      ? await inspectWebsiteDesign({ url: urlMatch[0] })
      : { note: "Provide a valid https:// URL to inspect." };
  } else if (plan.intent === "website-synthesis") {
    executionResult = generateCreativeDirections({
      brief: params.command,
      industry: "general",
      audience: "web & mobile users",
      store: params.store,
      patterns: params.patterns,
      prefs: params.prefs,
    });
  } else {
    executionResult = await researchWebsites({
      query: params.command,
      liveFetch: Boolean(params.liveFetch),
      maxProviders: 4,
    });
  }

  params.store.logAudit("command_executed", "command-engine", null, {
    intent: plan.intent,
    command: params.command,
  });

  return { plan, executionResult };
}

export function generateCreativeDirections(params: {
  brief: string;
  industry: string;
  audience: string;
  projectId?: string | null;
  store: KnowledgeStore;
  patterns: PatternLibrary;
  prefs: UserPreferenceStore;
}) {
  const knowledge = params.store.retrieveHybrid({
    query: `${params.industry} ${params.brief}`,
    topK: 5,
    projectId: params.projectId ?? null,
  });
  const matchingPatterns = params.patterns.searchPatterns({
    query: params.brief,
    industry: params.industry,
    limit: 4,
  });
  const prefContext = params.prefs.resolveForContext(params.industry, params.projectId ?? null);

  const isConservative = /healthcare|medical|clinic|fintech|banking|legal/i.test(params.industry);

  const directions = isConservative
    ? [
        {
          name: "Clinical Clarity & Swiss Precision",
          recommendedMode: "anti-ai-slop",
          paletteDirection: "Pure white (#FFFFFF) & soft slate (#F8FAFC) with high-contrast navy/teal ink (WCAG AAA target)",
          typographyDirection: "Plus Jakarta Sans + Inter tabular numerals for scannable data",
          motionDirection: "Calm 180ms state transitions only; zero gratuitous parallax",
          rationale: `Tailored for ${params.industry} (${params.audience}); avoids dark cinematic clichés that reduce trust.`,
        },
        {
          name: "Structured Bento Knowledge Hub",
          recommendedMode: "spatial-bento",
          paletteDirection: "Warm stone (#F7F7F8) cards with 1px hairline borders",
          typographyDirection: "Clear editorial hierarchy with generous line height",
          motionDirection: "Subtle focus rings and accessible accordion/drawer transitions",
          rationale: "Organizes complex workflows cleanly without visual noise.",
        },
        {
          name: "Editorial Case-Led Trust Portal",
          recommendedMode: "anti-ai-slop",
          paletteDirection: "Warm alabaster (#FAFAFA) with single forest/cobalt brand accent",
          typographyDirection: "Editorial serif/sans pairing for credibility",
          motionDirection: "Prefers-reduced-motion compliant scroll reveals",
          rationale: "Balances warmth with institutional authority.",
        },
      ]
    : [
        {
          name: "Tactile Editorial Showcase",
          recommendedMode: "anti-ai-slop",
          paletteDirection: "Crisp light canvas (#FAFAFA) with sharp photography and high-contrast ink",
          typographyDirection: "Tightly tracked display sans + monospace technical metadata",
          motionDirection: "Restrained micro-interactions and crisp layout transitions",
          rationale: "Lets product photography and copy lead without dark-mode clichés.",
        },
        {
          name: "Choreographed Scroll Narrative",
          recommendedMode: "cinematic-scroll",
          paletteDirection: "Deep neutral charcoal (#0B0B0F) with focused brand accent",
          typographyDirection: "Expressive display headlines paired with clean UI body",
          motionDirection: "Damped requestAnimationFrame scroll chapters",
          rationale: "Best when a product story unfolds step-by-step across scroll beats.",
        },
        {
          name: "Interactive Spatial Depth Stage",
          recommendedMode: "interactive-3d",
          paletteDirection: "Adaptive surface with WebGL touch-reveal accent",
          typographyDirection: "Clean floating HUD typography over pointer-transparent canvas",
          motionDirection: "60fps DPR-clamped WebGL interaction with reduced-motion fallback",
          rationale: "High-engagement interactive direction for creative/tech showcases.",
        },
      ];

  return {
    brief: params.brief,
    industry: params.industry,
    audience: params.audience,
    directions,
    retrievedKnowledgeIds: knowledge.map((k) => k.item.id),
    recommendedPatterns: matchingPatterns.map((p) => ({ id: p.id, category: p.category, designPurpose: p.designPurpose })),
    preferencesApplied: prefContext.applied.map((p) => ({ key: p.key, value: p.value, scope: p.scope })),
    preferencesHeldBack: prefContext.heldBack.map((h) => ({ key: h.preference.key, reason: h.reason })),
  };
}
