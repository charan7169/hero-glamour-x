import * as parse5 from "parse5";
import postcss from "postcss";
import { ssrfSafeFetch, sanitizeUntrustedContent } from "../security/guard.js";
import { findIndividualReferences } from "./individualReferences.js";

export type ProviderCategory =
  | "creative-inspiration"
  | "creative-implementation"
  | "free-templates"
  | "component-libraries";

export interface ResearchProvider {
  id: string;
  name: string;
  category: ProviderCategory;
  baseUrl: string;
  feedOrApiUrl?: string;
  accessMethod: "public-api" | "rss" | "public-docs" | "permitted-web";
  licensingNote: string;
  topics: string[];
}

const DEFAULT_PROVIDERS: ResearchProvider[] = [
  // Creative inspiration
  { id: "awwwards", name: "Awwwards", category: "creative-inspiration", baseUrl: "https://www.awwwards.com", accessMethod: "permitted-web", licensingNote: "Inspiration only — never copy proprietary site code or assets.", topics: ["webgl", "scroll", "awwwards", "editorial", "motion", "3d"] },
  { id: "cosmos", name: "Cosmos.so", category: "creative-inspiration", baseUrl: "https://www.cosmos.so", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["art-direction", "typography", "editorial", "curation"] },
  { id: "siteinspire", name: "Siteinspire", category: "creative-inspiration", baseUrl: "https://www.siteinspire.com", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["editorial", "portfolio", "minimal", "typography"] },
  { id: "godly", name: "Godly", category: "creative-inspiration", baseUrl: "https://godly.website", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["saas", "motion", "3d", "interactions"] },
  { id: "behance", name: "Behance", category: "creative-inspiration", baseUrl: "https://www.behance.net", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["branding", "case-study", "editorial"] },
  { id: "dribbble", name: "Dribbble", category: "creative-inspiration", baseUrl: "https://dribbble.com", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["ui", "microinteractions", "mobile"] },
  { id: "hover-states", name: "Hover States", category: "creative-inspiration", baseUrl: "https://www.hoverstat.es", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["experimental", "kinetic", "brutalism", "scroll"] },
  { id: "curated-design", name: "Curated.design", category: "creative-inspiration", baseUrl: "https://www.curated.design", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["saas", "landing", "typography"] },
  { id: "lapa-ninja", name: "Lapa Ninja", category: "creative-inspiration", baseUrl: "https://www.lapa.ninja", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["landing", "startup", "product"] },
  { id: "arena", name: "Are.na", category: "creative-inspiration", baseUrl: "https://www.are.na", accessMethod: "public-api", licensingNote: "Research & moodboard curation.", topics: ["editorial", "swiss", "typography", "visual-research"] },
  { id: "css-design-awards", name: "CSS Design Awards", category: "creative-inspiration", baseUrl: "https://www.cssdesignawards.com", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["css", "motion", "webgl", "showcase"] },
  { id: "land-book", name: "Land-book", category: "creative-inspiration", baseUrl: "https://land-book.com", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["landing", "saas", "ecommerce", "portfolio"] },
  { id: "one-page-love", name: "One Page Love", category: "creative-inspiration", baseUrl: "https://onepagelove.com", accessMethod: "permitted-web", licensingNote: "Inspiration & listed free templates.", topics: ["one-page", "portfolio", "landing"] },
  { id: "muzli", name: "Muzli", category: "creative-inspiration", baseUrl: "https://muz.li", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["trends", "ui", "editorial"] },
  { id: "designspiration", name: "Designspiration", category: "creative-inspiration", baseUrl: "https://www.designspiration.com", accessMethod: "permitted-web", licensingNote: "Inspiration only.", topics: ["color", "typography", "poster"] },

  // Creative implementation
  { id: "codrops", name: "Codrops", category: "creative-implementation", baseUrl: "https://tympanus.net/codrops", feedOrApiUrl: "https://tympanus.net/codrops/feed/", accessMethod: "rss", licensingNote: "Tutorials & MIT/permissive demo code; verify per-repo license.", topics: ["webgl", "glsl", "scroll", "shader", "threejs", "transitions"] },
  { id: "github", name: "GitHub Open Source", category: "creative-implementation", baseUrl: "https://github.com", feedOrApiUrl: "https://api.github.com", accessMethod: "public-api", licensingNote: "Check SPDX license (MIT/Apache-2.0/BSD) per repository.", topics: ["webgl", "threejs", "scroll", "templates", "react", "portfolio"] },
  { id: "codepen", name: "CodePen", category: "creative-implementation", baseUrl: "https://codepen.io", accessMethod: "permitted-web", licensingNote: "Public pens are MIT unless specified; verify pen license.", topics: ["css", "svg", "microinteractions", "shader"] },
  { id: "stackblitz", name: "StackBlitz", category: "creative-implementation", baseUrl: "https://stackblitz.com", accessMethod: "permitted-web", licensingNote: "Check project repository license.", topics: ["react", "astro", "vite", "threejs"] },
  { id: "threejs-examples", name: "Three.js Examples", category: "creative-implementation", baseUrl: "https://threejs.org/examples/", accessMethod: "public-docs", licensingNote: "MIT License (mrdoob/three.js).", topics: ["webgl", "threejs", "3d", "shaders", "camera", "particles"] },
  { id: "r3f-docs", name: "React Three Fiber Docs", category: "creative-implementation", baseUrl: "https://r3f.docs.pmnd.rs", accessMethod: "public-docs", licensingNote: "MIT License (pmndrs/react-three-fiber).", topics: ["react", "threejs", "3d", "scroll", "webgl"] },
  { id: "gsap-docs", name: "GSAP Docs & Showcase", category: "creative-implementation", baseUrl: "https://gsap.com/docs/v3/", accessMethod: "public-docs", licensingNote: "GSAP Standard 'No Charge' License (free for non-paywalled commercial sites).", topics: ["gsap", "scrolltrigger", "timeline", "motion", "choreography"] },
  { id: "shadertoy", name: "Shadertoy", category: "creative-implementation", baseUrl: "https://www.shadertoy.com", accessMethod: "permitted-web", licensingNote: "Verify per-shader license (CC BY-NC-SA default unless MIT specified).", topics: ["glsl", "shader", "fragment", "distortion"] },
  { id: "mdn", name: "MDN Web Docs", category: "creative-implementation", baseUrl: "https://developer.mozilla.org", accessMethod: "public-docs", licensingNote: "CC-BY-SA 2.5 / MIT code samples.", topics: ["accessibility", "webgl", "css", "html", "reduced-motion", "performance"] },
  { id: "web-dev", name: "web.dev", category: "creative-implementation", baseUrl: "https://web.dev", accessMethod: "public-docs", licensingNote: "Apache-2.0 / CC-BY-4.0.", topics: ["performance", "core-web-vitals", "lcp", "cls", "accessibility"] },
  { id: "motion-docs", name: "Motion Documentation", category: "creative-implementation", baseUrl: "https://motion.dev/docs", accessMethod: "public-docs", licensingNote: "MIT License (Motion).", topics: ["motion", "react", "transitions", "scroll", "spring"] },

  // Free and reusable website templates
  { id: "html5up", name: "HTML5 UP", category: "free-templates", baseUrl: "https://html5up.net", accessMethod: "permitted-web", licensingNote: "Creative Commons Attribution 3.0 (CCA 3.0) — free with footer/credit attribution.", topics: ["portfolio", "editorial", "static", "responsive"] },
  { id: "webflow-cloneables", name: "Webflow Made in Webflow", category: "free-templates", baseUrl: "https://webflow.com/made-in-webflow", accessMethod: "permitted-web", licensingNote: "Verify individual cloneable license before reuse.", topics: ["scroll", "interactions", "landing", "portfolio"] },
  { id: "start-bootstrap", name: "Start Bootstrap", category: "free-templates", baseUrl: "https://startbootstrap.com", accessMethod: "public-api", licensingNote: "MIT License.", topics: ["portfolio", "landing", "dashboard", "static"] },
  { id: "astro-themes", name: "Astro Themes", category: "free-templates", baseUrl: "https://astro.build/themes/", accessMethod: "public-docs", licensingNote: "Filter by MIT/Apache-2.0 open-source themes.", topics: ["astro", "portfolio", "blog", "saas", "static"] },
  { id: "themewagon", name: "ThemeWagon Free", category: "free-templates", baseUrl: "https://themewagon.com/theme-price/free/", accessMethod: "permitted-web", licensingNote: "Free MIT / CC-BY templates (verify per template).", topics: ["bootstrap", "tailwind", "portfolio", "agency"] },
  { id: "cruip", name: "Cruip Open Templates", category: "free-templates", baseUrl: "https://github.com/cruip", accessMethod: "public-api", licensingNote: "MIT / GPL-3.0 (verify per repo).", topics: ["tailwind", "react", "nextjs", "saas", "landing"] },
  { id: "creative-tim", name: "Creative Tim Free", category: "free-templates", baseUrl: "https://www.creative-tim.com/templates/free", accessMethod: "permitted-web", licensingNote: "MIT License on free tier.", topics: ["dashboard", "tailwind", "react", "landing"] },

  // Component & interaction libraries
  { id: "shadcn-ui", name: "shadcn/ui", category: "component-libraries", baseUrl: "https://ui.shadcn.com", accessMethod: "public-docs", licensingNote: "MIT License.", topics: ["react", "tailwind", "accessibility", "radix", "components"] },
  { id: "react-bits", name: "React Bits", category: "component-libraries", baseUrl: "https://reactbits.dev", accessMethod: "public-docs", licensingNote: "MIT / Open-source animated React components.", topics: ["react", "animations", "text", "microinteractions"] },
  { id: "aceternity-ui", name: "Aceternity UI", category: "component-libraries", baseUrl: "https://ui.aceternity.com", accessMethod: "public-docs", licensingNote: "Free components open for copy; check pro license.", topics: ["tailwind", "motion", "3d", "cards"] },
  { id: "magic-ui", name: "Magic UI", category: "component-libraries", baseUrl: "https://magicui.dev", accessMethod: "public-docs", licensingNote: "MIT License.", topics: ["react", "tailwind", "bento", "motion"] },
  { id: "radix-ui", name: "Radix UI", category: "component-libraries", baseUrl: "https://www.radix-ui.com", accessMethod: "public-docs", licensingNote: "MIT License — WAI-ARIA compliant primitives.", topics: ["accessibility", "dialog", "menu", "react"] },
  { id: "headless-ui", name: "Headless UI", category: "component-libraries", baseUrl: "https://headlessui.com", accessMethod: "public-docs", licensingNote: "MIT License.", topics: ["accessibility", "tailwind", "react", "vue"] },
];

const providerRegistry = new Map<string, ResearchProvider>(
  DEFAULT_PROVIDERS.map((p) => [p.id, p])
);

export function registerResearchProvider(provider: ResearchProvider) {
  providerRegistry.set(provider.id, provider);
  return provider;
}

export function listResearchProviders(category?: ProviderCategory): ResearchProvider[] {
  const all = Array.from(providerRegistry.values());
  return category ? all.filter((p) => p.category === category) : all;
}

export async function researchWebsites(params: {
  query: string;
  category?: ProviderCategory;
  liveFetch?: boolean;
  maxProviders?: number;
}) {
  const qTokens = params.query.toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
  const candidates = listResearchProviders(params.category)
    .map((p) => {
      const hay = `${p.name} ${p.category} ${p.topics.join(" ")}`.toLowerCase();
      const hits = qTokens.filter((t) => hay.includes(t)).length;
      return { provider: p, hits };
    })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, params.maxProviders ?? 5);

  const liveFindings: Array<{
    providerId: string;
    url: string;
    fetched: boolean;
    discoveredItems: Array<{ title: string; url: string; summary: string; licenseHint: string }>;
    error?: string;
    untrustedSource: true;
  }> = [];

  if (params.liveFetch) {
    for (const { provider } of candidates) {
      try {
        if (provider.id === "github") {
          const ghUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(params.query)}&sort=stars&per_page=4`;
          const res = await ssrfSafeFetch(ghUrl, { timeoutMs: 6000, headers: { Accept: "application/vnd.github+json" } });
          const data = JSON.parse(res.text) as { items?: Array<Record<string, any>> };
          const items = (data.items || []).map((repo) => ({
            title: String(repo.full_name),
            url: String(repo.html_url),
            summary: sanitizeUntrustedContent(String(repo.description || "GitHub repo"), repo.html_url).safeText,
            licenseHint: String(repo.license?.spdx_id || "UNVERIFIED"),
          }));
          liveFindings.push({ providerId: "github", url: ghUrl, fetched: res.ok, discoveredItems: items, untrustedSource: true });
          continue;
        }

        if (provider.id === "codrops") {
          const rssUrl = "https://tympanus.net/codrops/feed/";
          const res = await ssrfSafeFetch(rssUrl, { timeoutMs: 6000, maxBytes: 240_000 });
          const itemMatches = Array.from(res.text.matchAll(/<item>([\s\S]*?)<\/item>/gi)).slice(0, 12);
          const parsedItems = itemMatches
            .map((m) => {
              const title = (m[1].match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i)?.[1] || "").trim();
              const link = (m[1].match(/<link>([\s\S]*?)<\/link>/i)?.[1] || "").trim();
              return {
                title,
                url: link,
                summary: sanitizeUntrustedContent(title, link).safeText,
                licenseHint: "Codrops tutorial/demo — check per-repo MIT license",
              };
            })
            .filter((it) => it.title && (qTokens.some((t) => it.title.toLowerCase().includes(t)) || qTokens.length === 0))
            .slice(0, 4);
          liveFindings.push({ providerId: "codrops", url: rssUrl, fetched: res.ok, discoveredItems: parsedItems, untrustedSource: true });
          continue;
        }

        if (provider.id === "mdn") {
          const mdnUrl = `https://developer.mozilla.org/api/v1/search?q=${encodeURIComponent(params.query)}&locale=en-US`;
          const res = await ssrfSafeFetch(mdnUrl, { timeoutMs: 6000, maxBytes: 180_000 });
          const data = JSON.parse(res.text) as { documents?: Array<Record<string, any>> };
          const items = (data.documents || []).slice(0, 4).map((d) => ({
            title: String(d.title || ""),
            url: `https://developer.mozilla.org${String(d.mdn_url || "")}`,
            summary: sanitizeUntrustedContent(String(d.summary || ""), `https://developer.mozilla.org${String(d.mdn_url || "")}`).safeText,
            licenseHint: "CC-BY-SA 2.5 / MIT code samples",
          }));
          liveFindings.push({ providerId: "mdn", url: mdnUrl, fetched: res.ok, discoveredItems: items, untrustedSource: true });
          continue;
        }

        const targetUrl = provider.feedOrApiUrl || provider.baseUrl;
        const res = await ssrfSafeFetch(targetUrl, { timeoutMs: 5000, maxBytes: 120_000 });
        const titleMatch = res.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || provider.name;
        liveFindings.push({
          providerId: provider.id,
          url: res.url,
          fetched: res.ok,
          discoveredItems: [
            {
              title: titleMatch,
              url: res.url,
              summary: sanitizeUntrustedContent(titleMatch, res.url).safeText,
              licenseHint: provider.licensingNote,
            },
          ],
          untrustedSource: true,
        });
      } catch (err: any) {
        liveFindings.push({
          providerId: provider.id,
          url: provider.feedOrApiUrl || provider.baseUrl,
          fetched: false,
          discoveredItems: [],
          error: err?.message || "Fetch blocked or unavailable",
          untrustedSource: true,
        });
      }
    }
  }

  return {
    query: params.query,
    matchedProviders: candidates.map((c) => c.provider),
    liveFindings,
    complianceNote: "Inspiration sources are analyzed for transferable design principles only; never copy proprietary code or media.",
  };
}

export interface LicensedRepoInspection {
  repo: string;
  url: string;
  author: string;
  licenseSpdx: string;
  reusable: boolean;
  reuseRestrictions: string;
  attributionRequired: boolean;
  commitOrVersion: string;
  dependencies: string[];
  explanation: string;
  sourceMode: "github-live-api" | "curated-verified-fallback";
}

const CURATED_TEMPLATES: LicensedRepoInspection[] = [
  {
    repo: "tailwindlabs/tailwindcss-templates-cruip-open",
    url: "https://github.com/cruip/open-react-template",
    author: "Cruip",
    licenseSpdx: "MIT",
    reusable: true,
    reuseRestrictions: "Permits commercial & private reuse with copyright notice.",
    attributionRequired: true,
    commitOrVersion: "main",
    dependencies: ["react", "tailwindcss"],
    explanation: "Clean SaaS/landing starter with responsive sections and zero-bloat utility CSS.",
    sourceMode: "curated-verified-fallback",
  },
  {
    repo: "satnaing/astro-paper",
    url: "https://github.com/satnaing/astro-paper",
    author: "Sat Naing",
    licenseSpdx: "MIT",
    reusable: true,
    reuseRestrictions: "Permits reuse with MIT license notice.",
    attributionRequired: true,
    commitOrVersion: "main",
    dependencies: ["astro", "tailwindcss"],
    explanation: "Accessible, fast editorial/portfolio blog & showcase architecture with zero client JS by default.",
    sourceMode: "curated-verified-fallback",
  },
  {
    repo: "StartBootstrap/startbootstrap-freelancer",
    url: "https://github.com/StartBootstrap/startbootstrap-freelancer",
    author: "Start Bootstrap",
    licenseSpdx: "MIT",
    reusable: true,
    reuseRestrictions: "Permits reuse with MIT license notice.",
    attributionRequired: true,
    commitOrVersion: "master",
    dependencies: ["bootstrap"],
    explanation: "Classic single-page portfolio layout with modal project previews and responsive grid.",
    sourceMode: "curated-verified-fallback",
  },
  {
    repo: "codrops/ScrollTriggerDemos",
    url: "https://github.com/codrops/OnScrollLayoutFormations",
    author: "Codrops (Mary Lou)",
    licenseSpdx: "MIT",
    reusable: true,
    reuseRestrictions: "MIT license; verify demo image/font rights separately.",
    attributionRequired: true,
    commitOrVersion: "main",
    dependencies: ["gsap", "lenis"],
    explanation: "Choreographed scroll-driven grid transformations using GSAP ScrollTrigger + Lenis.",
    sourceMode: "curated-verified-fallback",
  },
  {
    repo: "pmndrs/drei",
    url: "https://github.com/pmndrs/drei",
    author: "Poimandres",
    licenseSpdx: "MIT",
    reusable: true,
    reuseRestrictions: "MIT license.",
    attributionRequired: true,
    commitOrVersion: "main",
    dependencies: ["three", "@react-three/fiber"],
    explanation: "Production-tested React Three Fiber helpers including ScrollControls, Environment, and Html.",
    sourceMode: "curated-verified-fallback",
  },
];

const PERMISSIVE_LICENSES = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "CC0-1.0", "CC-BY-4.0", "CC-BY-3.0"]);

export async function inspectLicensedRepository(repoOrUrl: string): Promise<LicensedRepoInspection> {
  const match = repoOrUrl.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i) || repoOrUrl.match(/^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)$/);
  const slug = match ? match[1].replace(/\.git$/, "") : null;

  if (slug) {
    try {
      const apiRes = await ssrfSafeFetch(`https://api.github.com/repos/${slug}`, {
        timeoutMs: 5000,
        headers: { Accept: "application/vnd.github+json" },
      });
      if (apiRes.ok) {
        const data = JSON.parse(apiRes.text) as Record<string, any>;
        const spdx = String(data.license?.spdx_id || "NOASSERTION");
        const reusable = PERMISSIVE_LICENSES.has(spdx);
        return {
          repo: slug,
          url: String(data.html_url || `https://github.com/${slug}`),
          author: String(data.owner?.login || slug.split("/")[0]),
          licenseSpdx: spdx,
          reusable,
          reuseRestrictions: reusable
            ? `${spdx} allows reuse; retain copyright & license file.`
            : `License "${spdx}" is NOT verified permissive — DO NOT copy code automatically.`,
          attributionRequired: spdx !== "CC0-1.0",
          commitOrVersion: String(data.default_branch || "main"),
          dependencies: data.language ? [String(data.language)] : [],
          explanation: sanitizeUntrustedContent(String(data.description || "GitHub repository"), data.html_url).safeText,
          sourceMode: "github-live-api",
        };
      }
    } catch {
      // Fall through to curated fallback if offline/rate-limited
    }
  }

  const curated = CURATED_TEMPLATES.find(
    (t) => t.repo.toLowerCase() === (slug || repoOrUrl).toLowerCase() || t.url.toLowerCase() === repoOrUrl.toLowerCase()
  );
  if (curated) return curated;

  return {
    repo: slug || repoOrUrl,
    url: repoOrUrl,
    author: "unknown",
    licenseSpdx: "UNVERIFIED",
    reusable: false,
    reuseRestrictions: "Unverified or proprietary source. Do NOT copy code; extract general design principles only.",
    attributionRequired: true,
    commitOrVersion: "unknown",
    dependencies: [],
    explanation: "Live repository license could not be verified; marked non-reusable by default.",
    sourceMode: "curated-verified-fallback",
  };
}

export async function discoverFreeTemplates(params: { category?: string; limit?: number; liveVerify?: boolean }) {
  const limit = Math.max(1, Math.min(10, params.limit ?? 5));
  const q = (params.category || "").toLowerCase();
  const matched = CURATED_TEMPLATES.filter((t) =>
    !q || `${t.repo} ${t.explanation} ${t.dependencies.join(" ")}`.toLowerCase().includes(q)
  ).slice(0, limit);

  const templates = params.liveVerify
    ? await Promise.all(matched.map((t) => inspectLicensedRepository(t.url)))
    : matched;

  const individualReferences = findIndividualReferences(q || "webgl 3d scroll portfolio", limit);
  return {
    count: templates.length + individualReferences.length,
    providersChecked: listResearchProviders("free-templates").map((p) => ({ name: p.name, baseUrl: p.baseUrl, license: p.licensingNote })),
    templates,
    individualReferences,
  };
}

export async function inspectWebsiteDesign(params: {
  url?: string;
  html?: string;
}) {
  let html = params.html ?? "";
  let fetchedUrl = params.url ?? "inline-html";
  let fetchNote = "Analyzed provided HTML.";

  if (!html && params.url) {
    const res = await ssrfSafeFetch(params.url, { timeoutMs: 6000, maxBytes: 350_000 });
    html = res.text;
    fetchedUrl = res.url;
    fetchNote = `Fetched ${res.status} (${res.contentType}) via SSRF-protected HTTP client.`;
  }

  const doc = parse5.parse(html || "<html></html>");
  const styles: string[] = [];
  let title = "";
  let headingCount = 0;
  let imgCount = 0;
  let canvasCount = 0;
  let videoCount = 0;
  let hasViewport = false;

  const walk = (n: any) => {
    if (!n) return;
    if (n.tagName) {
      const t = String(n.tagName).toLowerCase();
      if (t === "title") title = (n.childNodes || []).map((c: any) => c.value || "").join("").trim();
      if (/^h[1-6]$/.test(t)) headingCount += 1;
      if (t === "img") imgCount += 1;
      if (t === "canvas") canvasCount += 1;
      if (t === "video") videoCount += 1;
      if (t === "meta" && (n.attrs || []).some((a: any) => a.name === "name" && a.value === "viewport")) hasViewport = true;
      if (t === "style") styles.push((n.childNodes || []).map((c: any) => c.value || "").join(""));
    }
    if (Array.isArray(n.childNodes)) n.childNodes.forEach(walk);
  };
  walk(doc);

  const colors = new Set<string>();
  const fonts = new Set<string>();
  let usesGridOrFlex = false;
  let animationRules = 0;

  try {
    const cssRoot = postcss.parse(styles.join("\n"));
    cssRoot.walkDecls((d) => {
      const hexes = d.value.match(/#[0-9a-fA-F]{3,8}\b/g);
      if (hexes) hexes.forEach((h) => colors.add(h.toLowerCase()));
      if (d.prop === "font-family") fonts.add(d.value.trim());
      if (d.prop === "display" && /grid|flex/i.test(d.value)) usesGridOrFlex = true;
      if (/animation|transition/i.test(d.prop)) animationRules += 1;
    });
  } catch {
    // ignore malformed inline style blocks
  }

  return {
    sourceUrl: fetchedUrl,
    untrustedSource: true,
    fetchNote,
    observedFacts: {
      title: sanitizeUntrustedContent(title, fetchedUrl).safeText,
      hasViewportMeta: hasViewport,
      headingCount,
      imgCount,
      canvasCount,
      videoCount,
      detectedHexColors: Array.from(colors).slice(0, 16),
      detectedFontFamilies: Array.from(fonts).slice(0, 8),
      usesGridOrFlex,
      cssAnimationRules: animationRules,
    },
    visualInspectionCoverage: {
      visualScreenshotAnalyzed: false,
      warning: "HTML/CSS AST only — visual composition cannot be claimed from HTML parsing alone without a Playwright screenshot + vision pass.",
    },
    ideologyExtractionTemplate: {
      distinctiveTraits: canvasCount > 0 ? "Interactive WebGL/Canvas stage" : videoCount > 0 ? "Media/scroll-led storytelling" : "Typography & layout-driven editorial",
      reusablePrinciples: [
        usesGridOrFlex ? "Responsive CSS Grid/Flex layout structure" : "Standard flow layout",
        hasViewport ? "Mobile viewport meta configured" : "Missing mobile viewport meta",
      ],
      brandSpecificNonReusable: ["Proprietary brand copy, logos, and custom product imagery"],
    },
  };
}
