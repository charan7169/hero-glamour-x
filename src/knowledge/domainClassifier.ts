import { DetectedDomain } from "../creative/domainIntelligence.js";

export interface DomainIntentSignal {
  domain: DetectedDomain | "general";
  confidence: number;
  matchedTerms: string[];
  expansionTerms: string[];
}

const DOMAIN_LEXICON: Record<DetectedDomain, { triggers: string[]; expansions: string[] }> = {
  "voice-artist": {
    triggers: [
      "voice artist", "voiceover", "voice-over", "voice over", "narrator", "narration",
      "dubbing", "audition", "demo reel", "recording sample", "recording samples",
      "playable recording", "audio reel", "vocal", "casting", "spoken word",
      "documentary narration", "commercial read", "voice talent", "audio portfolio",
      "voicover", "narator",
    ],
    expansions: ["voice-artist", "audio", "portfolio", "reel", "transcript", "playback", "audition"],
  },
  "motorcycle-bike": {
    triggers: [
      "motorcycle", "motorbike", "bike", "two-wheeler", "two wheeler", "scooter",
      "riding showcase", "automotive", "exhaust", "chassis", "glamour", "ducati",
      "yamaha", "honda", "motocycle", "moto",
    ],
    expansions: ["motorcycle", "automotive", "hero", "booking"],
  },
  "gym-fitness": {
    triggers: [
      "gym", "fitness", "workout", "crossfit", "strength", "bodybuilding",
      "personal trainer", "athletic", "coaching", "class schedule", "membership",
      "wellness studio", "training floor", "yoga", "fitnes",
    ],
    expansions: ["gym", "fitness", "schedule", "pricing", "contrast", "booking"],
  },
  "physical-product": {
    triggers: [
      "ecommerce", "e-commerce", "online store", "product catalog", "variant selector",
      "swatch", "swatches", "shopping", "shopper", "shoppers", "checkout", "watch",
      "sneaker", "headphone", "perfume", "gadget", "bottle", "physical product",
      "color finish", "finish", "finishes", "stock update", "stock updates", "stock",
      "cost", "colorway",
    ],
    expansions: ["ecommerce", "product", "swatches", "variant", "pricing"],
  },
  "music-artist": {
    triggers: [
      "music artist", "album", "discography", "singer", "rapper", "dj", "concert",
      "tracklist", "band", "hip-hop", "hip hop", "vinyl", "tour dates", "artist portfolio",
      "rotating vinyl", "record archive", "album wheel", "spatial discography",
    ],
    expansions: ["music", "audio", "editorial", "portfolio", "media", "discography", "vinyl"],
  },
  "healthcare-trust": {
    triggers: [
      "healthcare", "hospital", "clinic", "dental", "doctor", "medical",
      "therapy", "patient", "telehealth", "clinical", "wellness clinic",
    ],
    expansions: ["accessibility", "contrast", "readability", "usability", "navigation"],
  },
  "saas-tech": {
    triggers: [
      "saas", "developer platform", "software", "api", "dashboard", "b2b",
      "startup", "cloud", "cli", "workspace", "enterprise app",
    ],
    expansions: ["navigation", "typography", "accessibility", "performance", "usability"],
  },
  "editorial-portfolio": {
    triggers: [
      "editorial", "case study", "creative portfolio", "typography", "art direction",
      "studio archive", "design agency", "magazine",
    ],
    expansions: ["editorial", "typography", "clamp", "readability", "art-direction"],
  },
};

export function classifyDomainIntent(query: string): DomainIntentSignal {
  const q = query.toLowerCase();
  let bestDomain: DetectedDomain | "general" = "general";
  let bestScore = 0;
  let bestMatches: string[] = [];

  for (const [domain, spec] of Object.entries(DOMAIN_LEXICON) as Array<[DetectedDomain, { triggers: string[]; expansions: string[] }]>) {
    const matched = spec.triggers.filter((t) => q.includes(t));
    // Weight multi-word triggers higher than single words so specific intent wins over generic terms
    const score = matched.reduce((acc, t) => acc + (t.includes(" ") ? 2.2 : 1.0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
      bestMatches = matched;
    }
  }

  if (bestDomain === "general") {
    return { domain: "general", confidence: 0, matchedTerms: [], expansionTerms: [] };
  }

  return {
    domain: bestDomain,
    confidence: Number(Math.min(0.98, 0.55 + bestScore * 0.12).toFixed(2)),
    matchedTerms: bestMatches,
    expansionTerms: DOMAIN_LEXICON[bestDomain].expansions,
  };
}

export function computeDomainRelevance(
  signal: DomainIntentSignal,
  itemTags: string[],
  itemTitle: string,
  itemId: string
): number {
  if (signal.domain === "general") return 0;
  const hay = `${itemId} ${itemTitle} ${itemTags.join(" ")}`.toLowerCase();
  const domainKey = signal.domain.replace("-", " ");
  if (itemId.toLowerCase().includes(signal.domain) || hay.includes(signal.domain) || hay.includes(domainKey)) {
    return 1.0;
  }
  const overlap = signal.expansionTerms.filter((t) => hay.includes(t)).length;
  return Number(Math.min(0.85, overlap / Math.max(1, signal.expansionTerms.length)).toFixed(3));
}
