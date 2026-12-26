import { KnowledgeStore } from "../knowledge/store.js";
import { redactSecrets } from "../security/guard.js";

export type PatternCategory =
  | "hero-sections"
  | "navigation-systems"
  | "cinematic-preloaders"
  | "editorial-layouts"
  | "horizontal-scrolling"
  | "scroll-driven-3d"
  | "rotating-objects"
  | "exploded-3d-views"
  | "camera-fly-throughs"
  | "shader-transitions"
  | "image-distortion"
  | "kinetic-typography"
  | "interactive-galleries"
  | "audio-interfaces"
  | "product-showcases"
  | "portfolio-layouts"
  | "mobile-interactions"
  | "page-transitions"
  | "microinteractions"
  | "accessible-animation";

export interface CreativePattern {
  id: string;
  category: PatternCategory;
  designPurpose: string;
  visualDescription: string;
  suitableIndustries: string[];
  technicalImplementation: string;
  dependencies: string[];
  sourceProvenance: string;
  licensingStatus: string;
  performanceCharacteristics: string;
  accessibilityConsiderations: string;
  responsiveBehavior: string;
  knownLimitations: string;
  testedExample: string;
  validationStatus: "candidate" | "validated" | "trusted" | "failed";
  version: number;
  updatedAt: string;
}

const SEED_PATTERNS: Array<Omit<CreativePattern, "updatedAt">> = [
  {
    id: "pat-editorial-swiss-hero",
    category: "editorial-layouts",
    designPurpose: "High-trust editorial opening without dark-mode or neon clichés.",
    visualDescription: "Asymmetric 12-column grid on #FFFFFF with tight negative-tracking display type, 1px hairline dividers, and a single crisp primary action.",
    suitableIndustries: ["healthcare", "fintech", "legal", "saas", "publishing"],
    technicalImplementation: "CSS Grid (12 cols desktop -> 1 col mobile), fluid clamp() typography, semantic <header>/<main>/<h1>.",
    dependencies: [],
    sourceProvenance: "Internal Anti-AI-Slop Pattern",
    licensingStatus: "MIT",
    performanceCharacteristics: "Zero JS runtime cost; LCP < 800ms.",
    accessibilityConsiderations: "WCAG AA >= 7:1 ink contrast, full keyboard nav, prefers-reduced-motion respected.",
    responsiveBehavior: "Stacks cleanly at <= 768px with >= 44px touch targets.",
    knownLimitations: "Relies on strong copywriting and sharp photography to avoid feeling bare.",
    testedExample: "<main><h1>Precision Clinical Analytics</h1></main>",
    validationStatus: "trusted",
    version: 1,
  },
  {
    id: "pat-scroll-damped-webgl",
    category: "scroll-driven-3d",
    designPurpose: "Smooth scroll-driven 3D camera/object choreography without scroll-jank.",
    visualDescription: "Pinned 100dvh WebGL canvas whose camera/rotation lerps smoothly toward scroll progress while HTML overlays remain pointer-transparent.",
    suitableIndustries: ["automotive", "hardware", "creative-agency", "music"],
    technicalImplementation: "requestAnimationFrame lerp loop + Math.min(devicePixelRatio, 2) + webglcontextlost handler + prefers-reduced-motion static fallback.",
    dependencies: ["three"],
    sourceProvenance: "MDN WebGL Best Practices + Three.js MIT",
    licensingStatus: "MIT",
    performanceCharacteristics: "60fps with DPR <= 2; zero layout thrash.",
    accessibilityConsiderations: "HUD overlays carry semantic landmarks; animation pauses under reduced-motion.",
    responsiveBehavior: "Adjusts FOV and camera distance on portrait screens.",
    knownLimitations: "Requires WebGL2; falls back to static high-res frame on low-GPU devices.",
    testedExample: "renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));",
    validationStatus: "trusted",
    version: 1,
  },
  {
    id: "pat-accessible-mobile-drawer",
    category: "mobile-interactions",
    designPurpose: "Uncluttered mobile navigation with >= 44px tap targets and ESC/backdrop dismiss.",
    visualDescription: "Compact top bar (brand + primary CTA + hamburger) opening a full-height accessible drawer on <= 960px viewports.",
    suitableIndustries: ["all"],
    technicalImplementation: "Native <button> controls, aria-expanded state, min-height: 44px, scroll-margin-top on section anchors.",
    dependencies: [],
    sourceProvenance: "W3C WCAG 2.2 + Hero Glamour X Audit",
    licensingStatus: "MIT",
    performanceCharacteristics: "Compositor-only transform/opacity drawer transition.",
    accessibilityConsiderations: "Keyboard focusable, Escape key close, >= 44x44px hitboxes.",
    responsiveBehavior: "Visible <= 960px; desktop uses inline header links.",
    knownLimitations: "Requires focus trap when drawer is open.",
    testedExample: "<button type=\"button\" aria-expanded=\"false\" style=\"min-height:44px;min-width:44px\">Menu</button>",
    validationStatus: "trusted",
    version: 1,
  },
];

export class PatternLibrary {
  constructor(private readonly store: KnowledgeStore) {
    this.initTable();
    this.seed();
  }

  private initTable() {
    this.store.getRawDb().exec(`
      CREATE TABLE IF NOT EXISTS implementation_patterns (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        design_purpose TEXT NOT NULL,
        visual_description TEXT NOT NULL,
        suitable_industries_json TEXT NOT NULL,
        technical_implementation TEXT NOT NULL,
        dependencies_json TEXT NOT NULL,
        source_provenance TEXT NOT NULL,
        licensing_status TEXT NOT NULL,
        performance_characteristics TEXT NOT NULL,
        accessibility_considerations TEXT NOT NULL,
        responsive_behavior TEXT NOT NULL,
        known_limitations TEXT NOT NULL,
        tested_example TEXT NOT NULL,
        validation_status TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );
    `);
  }

  private seed() {
    const row = this.store.getRawDb().prepare("SELECT COUNT(*) as cnt FROM implementation_patterns").get() as { cnt: number };
    if (row.cnt > 0) return;
    const now = new Date().toISOString();
    for (const p of SEED_PATTERNS) {
      this.savePattern({ ...p, updatedAt: now });
    }
  }

  public savePattern(p: CreativePattern) {
    const cleanExample = redactSecrets(p.testedExample).sanitized;
    this.store
      .getRawDb()
      .prepare(`
        INSERT INTO implementation_patterns (
          id, category, design_purpose, visual_description, suitable_industries_json,
          technical_implementation, dependencies_json, source_provenance, licensing_status,
          performance_characteristics, accessibility_considerations, responsive_behavior,
          known_limitations, tested_example, validation_status, version, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          category=excluded.category,
          design_purpose=excluded.design_purpose,
          visual_description=excluded.visual_description,
          suitable_industries_json=excluded.suitable_industries_json,
          technical_implementation=excluded.technical_implementation,
          dependencies_json=excluded.dependencies_json,
          source_provenance=excluded.source_provenance,
          licensing_status=excluded.licensing_status,
          performance_characteristics=excluded.performance_characteristics,
          accessibility_considerations=excluded.accessibility_considerations,
          responsive_behavior=excluded.responsive_behavior,
          known_limitations=excluded.known_limitations,
          tested_example=excluded.tested_example,
          validation_status=excluded.validation_status,
          version=excluded.version,
          updated_at=excluded.updated_at
      `)
      .run(
        p.id,
        p.category,
        p.designPurpose,
        p.visualDescription,
        JSON.stringify(p.suitableIndustries),
        p.technicalImplementation,
        JSON.stringify(p.dependencies),
        p.sourceProvenance,
        p.licensingStatus,
        p.performanceCharacteristics,
        p.accessibilityConsiderations,
        p.responsiveBehavior,
        p.knownLimitations,
        cleanExample,
        p.validationStatus,
        p.version,
        p.updatedAt
      );
  }

  public searchPatterns(params: {
    query?: string;
    category?: PatternCategory;
    industry?: string;
    limit?: number;
    includeUnverified?: boolean;
  }): CreativePattern[] {
    const rows = params.category
      ? (this.store.getRawDb().prepare("SELECT * FROM implementation_patterns WHERE category = ?").all(params.category) as Array<Record<string, unknown>>)
      : (this.store.getRawDb().prepare("SELECT * FROM implementation_patterns").all() as Array<Record<string, unknown>>);

    const parsed: CreativePattern[] = rows
      .map((r) => ({
        id: String(r.id),
        category: r.category as PatternCategory,
        designPurpose: String(r.design_purpose),
        visualDescription: String(r.visual_description),
        suitableIndustries: JSON.parse(String(r.suitable_industries_json)),
        technicalImplementation: String(r.technical_implementation),
        dependencies: JSON.parse(String(r.dependencies_json)),
        sourceProvenance: String(r.source_provenance),
        licensingStatus: String(r.licensing_status),
        performanceCharacteristics: String(r.performance_characteristics),
        accessibilityConsiderations: String(r.accessibility_considerations),
        responsiveBehavior: String(r.responsive_behavior),
        knownLimitations: String(r.known_limitations),
        testedExample: String(r.tested_example),
        validationStatus: r.validation_status as CreativePattern["validationStatus"],
        version: Number(r.version),
        updatedAt: String(r.updated_at),
      }))
      .filter((p) => (params.includeUnverified ? true : p.validationStatus === "trusted" || p.validationStatus === "validated"));

    const qTokens = (params.query || "").toLowerCase().split(/\s+/).filter(Boolean);
    const ind = (params.industry || "").toLowerCase();

    return parsed
      .map((p) => {
        const hay = `${p.id} ${p.category} ${p.designPurpose} ${p.visualDescription} ${p.technicalImplementation} ${p.suitableIndustries.join(" ")}`.toLowerCase();
        const qScore = qTokens.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
        const indScore = ind && (p.suitableIndustries.includes("all") || p.suitableIndustries.some((s) => s.toLowerCase().includes(ind))) ? 2 : 0;
        return { p, score: qScore + indScore };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, params.limit ?? 6)
      .map((x) => x.p);
  }
}
