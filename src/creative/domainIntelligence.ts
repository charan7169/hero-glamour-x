export type DetectedDomain =
  | "voice-artist"
  | "gym-fitness"
  | "motorcycle-bike"
  | "physical-product"
  | "saas-tech"
  | "music-artist"
  | "healthcare-trust"
  | "editorial-portfolio";

export interface DomainProfile {
  domain: DetectedDomain;
  label: string;
  designMode: "anti-ai-slop" | "cinematic-scroll" | "spatial-bento" | "interactive-3d";
  visualDirection: {
    palette: string[];
    typography: string;
    layoutArchitecture: string;
    motionFeel: string;
    mediaStyle: string;
    avoid: string[];
  };
  storyArcBeats: Array<{
    phase: string;
    durationSec: number;
    cameraMove: string;
    visualFocus: string;
    scrollStopLabel: string;
    narrationHint: string;
    audioCue: string;
  }>;
}

const DOMAIN_PROFILES: Record<DetectedDomain, DomainProfile> = {
  "voice-artist": {
    domain: "voice-artist",
    label: "Voice Artist / Audio Creator",
    designMode: "anti-ai-slop",
    visualDirection: {
      palette: ["#0E0E10", "#F7F4EE", "#C89B5B", "#26262B"],
      typography: "Warm editorial serif display + clean grotesque body",
      layoutArchitecture: "Studio showcase with prominent playable audio reel bar, vocal range filters, client credits, and instant booking drawer",
      motionFeel: "Smooth acoustic waveform pulses and gentle fade-slides (no harsh flashes or cluttered 3D gimmicks)",
      mediaStyle: "Warm studio condenser mic macro photography, acoustic foam textures, authentic recording booth portraits",
      avoid: ["Neon cyberpunk grids", "Auto-playing loud audio without consent", "Stock microphone clipart"],
    },
    storyArcBeats: [
      { phase: "Hook — Silence to Voice", durationSec: 4, cameraMove: "Slow macro dolly into brass condenser mic", visualFocus: "Warm studio booth light catching mic mesh as first waveform blooms", scrollStopLabel: "THE VOICE", narrationHint: "Open with a resonant, intimate one-liner establishing range and warmth.", audioCue: "Soft room tone -> crisp vocal intake -> warm breathy chord" },
      { phase: "Range & Commercial Demo", durationSec: 6, cameraMove: "Smooth rack focus from pop filter to talent profile", visualFocus: "Split-screen energy showing commercial, narration, and character delivery shifts", scrollStopLabel: "VERSATILE RANGE", narrationHint: "Contrast calm authority, playful energy, and dramatic storytelling.", audioCue: "Subtle tempo lift, clean compression" },
      { phase: "Craft & Studio Trust", durationSec: 5, cameraMove: "Overhead glide across acoustic console & waveform timeline", visualFocus: "Broadcast-ready signal chain, clean takes, fast turnaround", scrollStopLabel: "BROADCAST READY", narrationHint: "Emphasize studio-grade clarity and reliable remote sessions.", audioCue: "Warm ambient pad, minimal percussion" },
      { phase: "Call to Action", durationSec: 4, cameraMove: "Gentle pull-back to clean framed title card", visualFocus: "Direct booking CTA, email, and live session availability", scrollStopLabel: "BOOK A SESSION", narrationHint: "Close with a memorable signature line inviting the audience to hear more.", audioCue: "Resolving warm acoustic chime" },
    ],
  },
  "gym-fitness": {
    domain: "gym-fitness",
    label: "Gym / Athletic Performance & Coaching",
    designMode: "cinematic-scroll",
    visualDirection: {
      palette: ["#09090B", "#F4F4F5", "#EF4444", "#27272A"],
      typography: "High-impact condensed grotesque display + tabular numeric metrics for PRs/plans",
      layoutArchitecture: "Bold hero motion reel, training program grid, transformation proof cards, class schedule, and trial-pass CTA",
      motionFeel: "Snappy kinetic cuts, decisive spring physics, scroll-synced stamina/progress indicators",
      mediaStyle: "High-contrast directional sweat/chalk photography, real gym floor footage, authentic coaching moments",
      avoid: ["Soft pastel wellness clichés for strength gyms", "Unreadable overlaid text on busy photos", "Generic stock dumbbell icons"],
    },
    storyArcBeats: [
      { phase: "Hook — First Rep", durationSec: 4, cameraMove: "Low-angle tracking push toward chalk dust burst", visualFocus: "Hands gripping knurled barbell, controlled breath before lift", scrollStopLabel: "BUILT FOR MORE", narrationHint: "Short, punchy cadence focused on discipline and grit.", audioCue: "Chalk clap + sub-bass heartbeat" },
      { phase: "Momentum — Training Floor", durationSec: 6, cameraMove: "Dynamic whip-pan across sled push, ropes, and coached form", visualFocus: "Real athletes training together with focused coaching cues", scrollStopLabel: "REAL COACHING", narrationHint: "Highlight structured programming, progressive overload, and community.", audioCue: "Driving percussive pulse" },
      { phase: "Proof — Strength & Results", durationSec: 5, cameraMove: "Crisp steadicam orbit around athlete recovery & metric board", visualFocus: "Measurable progress milestones and safe technique", scrollStopLabel: "MEASURABLE RESULTS", narrationHint: "Focus on sustainable strength, mobility, and consistency.", audioCue: "Rising rhythmic snare build" },
      { phase: "Call to Action", durationSec: 4, cameraMove: "Confident hold on gym wordmark & pass CTA", visualFocus: "Free trial / intro session booking button", scrollStopLabel: "CLAIM FREE PASS", narrationHint: "Direct challenge: start your first session this week.", audioCue: "Heavy bass drop -> clean silence" },
    ],
  },
  "motorcycle-bike": {
    domain: "motorcycle-bike",
    label: "Motorcycle / Automotive Showcase",
    designMode: "cinematic-scroll",
    visualDirection: {
      palette: ["#0A0A0C", "#FFFFFF", "#DC2626", "#1F2937"],
      typography: "Sport-italic grotesque display + crisp technical mono specs",
      layoutArchitecture: "Full-bleed scroll-scrubbed film hero, exploded mechanical callouts, color-variant switcher, and test-ride booking",
      motionFeel: "Smooth scroll-paused film checkpoints, precision mechanical ease-out, responsive landscape/portrait crop",
      mediaStyle: "Real track/road cinematography, exact production model continuity, metallic paint & LED signature close-ups",
      avoid: ["Changing bike model across shots", "Floating fake HUD spam", "Tiny unreadable mobile booking forms"],
    },
    storyArcBeats: [
      { phase: "Hook — Track Launch", durationSec: 5, cameraMove: "Low tracking shot chasing rear wheel down straight", visualFocus: "Rider launches the exact production motorcycle at golden hour", scrollStopLabel: "LAUNCH SEQUENCE", narrationHint: "Establish raw speed, road presence, and unmistakable silhouette.", audioCue: "Deep exhaust rev + wind whoosh" },
      { phase: "Mechanical Pop-Out — Engine", durationSec: 5, cameraMove: "Orbital slow-motion hold with background bokeh", visualFocus: "Cutaway/exploded focus on engine block specs then smooth reassembly", scrollStopLabel: "PRECISION ENGINE", narrationHint: "Deliver exact displacement, torque, and fuel-efficiency facts.", audioCue: "Precision mechanical click + turbine hum" },
      { phase: "Safety & Control — Braking / Cruise", durationSec: 5, cameraMove: "Tight wheel-level pan to disc caliper & handlebar switch", visualFocus: "Disc brake bite, LED DRL signature, and highway cruise control", scrollStopLabel: "TOTAL CONTROL", narrationHint: "Highlight rider confidence, stopping power, and everyday comfort.", audioCue: "Crisp metallic lock + steady road hum" },
      { phase: "Color Variants & Lifestyle", durationSec: 6, cameraMove: "360-degree sweep revealing paint flakes & real pillion comfort", visualFocus: "Seamless paint transition across official colorways and safe pillion ride", scrollStopLabel: "CHOOSE YOUR LIVERY", narrationHint: "Connect styling pride with genuine comfort and loyalty.", audioCue: "Warm uplifting synth swell" },
      { phase: "Finale — Book Test Ride", durationSec: 4, cameraMove: "Slow pull-back to clean brand badge & CTA", visualFocus: "Clean wordmark, variant selector, and priority test-ride CTA", scrollStopLabel: "BOOK TEST RIDE", narrationHint: "Short, confident closing line inviting the rider to own the road.", audioCue: "Clean engine idle fade" },
    ],
  },
  "physical-product": {
    domain: "physical-product",
    label: "Physical Product / E-Commerce Launch",
    designMode: "interactive-3d",
    visualDirection: {
      palette: ["#FAFAF9", "#18181B", "#2563EB", "#E7E5E4"],
      typography: "Precision neo-grotesque display + clean legible body & price numerals",
      layoutArchitecture: "Clean product hero with finish/variant picker, interactive detail callouts, comparison specs, reviews, and sticky buy bar",
      motionFeel: "Tactile physics, micro-feedback on swatch switches, crisp scroll-revealed craftsmanship details",
      mediaStyle: "Studio macro texture photography, real scale in-hand shots, consistent lighting across every angle",
      avoid: ["AI-slop glowing purple backgrounds", "Unverified fake reviews", "Hidden pricing or checkout friction"],
    },
    storyArcBeats: [
      { phase: "Hook — Material Reveal", durationSec: 4, cameraMove: "Macro slider across primary surface texture", visualFocus: "Light sweeping across real product finish, edges, and logo", scrollStopLabel: "CRAFTED TO LAST", narrationHint: "Open with tactile quality and the problem it solves.", audioCue: "Subtle tactile click + airy chime" },
      { phase: "Feature Breakdown", durationSec: 6, cameraMove: "Controlled orbit highlighting key functional component", visualFocus: "Real-world use in hand showing durability and ergonomics", scrollStopLabel: "DESIGNED FOR DAILY USE", narrationHint: "State the top 2–3 concrete differentiators without fluff.", audioCue: "Light rhythmic percussion" },
      { phase: "Lineup & Variants", durationSec: 4, cameraMove: "Clean overhead pan across color/finish options", visualFocus: "All official colorways aligned neatly in identical lighting", scrollStopLabel: "PICK YOUR FINISH", narrationHint: "Guide the buyer to their personal fit or finish.", audioCue: "Clean uplifting swell" },
      { phase: "Call to Action", durationSec: 4, cameraMove: "Locked hero packshot with generous whitespace", visualFocus: "Clear price/value badge and direct Buy / Pre-order button", scrollStopLabel: "ORDER NOW", narrationHint: "Simple, confident closing call to action.", audioCue: "Warm resolving chord" },
    ],
  },
  "saas-tech": {
    domain: "saas-tech",
    label: "SaaS / Developer Platform",
    designMode: "spatial-bento",
    visualDirection: {
      palette: ["#FFFFFF", "#0F172A", "#4F46E5", "#F1F5F9"],
      typography: "Clean geometric sans + crisp monospace for code/CLI snippets",
      layoutArchitecture: "Value-first hero with live interactive preview, structured bento capability grid, security/trust strip, transparent pricing",
      motionFeel: "Fast, crisp state transitions (150–250ms), zero sluggish scroll hijacking",
      mediaStyle: "Real crisp product UI captures, live code blocks, clean architecture diagrams",
      avoid: ["Generic buzzword headlines", "Empty floating glass orbs", "Fake glowing dashboards"],
    },
    storyArcBeats: [
      { phase: "Hook — Pain to Clarity", durationSec: 4, cameraMove: "Snap zoom into clean product workspace", visualFocus: "Replacing messy workflow with one clear command/view", scrollStopLabel: "SHIP FASTER", narrationHint: "Name the exact user pain and immediate relief.", audioCue: "Crisp keyboard tap + clean synth pulse" },
      { phase: "Core Workflow Demo", durationSec: 7, cameraMove: "Guided screen pan following real cursor/action", visualFocus: "End-to-end task completion in 3 concrete steps", scrollStopLabel: "REAL WORKFLOW", narrationHint: "Walk through speed, reliability, and integration simplicity.", audioCue: "Steady upbeat electronic tick" },
      { phase: "Trust & Scale", durationSec: 4, cameraMove: "Steady framing of metrics & security badges", visualFocus: "Latency, uptime, SSO/OAuth, and team collaboration", scrollStopLabel: "PRODUCTION READY", narrationHint: "Reassure technical buyers with real facts.", audioCue: "Subtle warm chord lift" },
      { phase: "Call to Action", durationSec: 3, cameraMove: "Clean centered lockup", visualFocus: "Start free / Book demo CTA", scrollStopLabel: "TRY IT FREE", narrationHint: "Clear zero-friction next step.", audioCue: "Clean chime" },
    ],
  },
  "music-artist": {
    domain: "music-artist",
    label: "Music Artist / Album Release",
    designMode: "cinematic-scroll",
    visualDirection: {
      palette: ["#09090B", "#F4F1EA", "#D97706", "#1C1917"],
      typography: "Expressive display serif/grotesk + raw editorial captions",
      layoutArchitecture: "Full-bleed visual mood hero, tracklist audio previewer, tour dates, merch/vinyl drop, mailing list",
      motionFeel: "Rhythmic, atmospheric transitions with reduced-motion fallback",
      mediaStyle: "Authentic 35mm film grain portraits, live stage energy, original cover artwork",
      avoid: ["Corporate SaaS card grids", "Generic stock instruments"],
    },
    storyArcBeats: [
      { phase: "Hook — Atmosphere", durationSec: 5, cameraMove: "Handheld drift through moody stage backlight", visualFocus: "Artist silhouette entering the frame before the first beat", scrollStopLabel: "OUT NOW", narrationHint: "Let mood and sound lead; keep copy minimal.", audioCue: "Intro ambient stem + vinyl crackle" },
      { phase: "Drop — Chorus Energy", durationSec: 6, cameraMove: "Beat-synced cuts across performance & crowd", visualFocus: "High-energy authentic performance footage", scrollStopLabel: "LISTEN NOW", narrationHint: "Short lyric/tagline anchor.", audioCue: "Main track hook" },
      { phase: "Story & Tour", durationSec: 4, cameraMove: "Slow pull-back to intimate portrait", visualFocus: "Album art, release date, and key tour cities", scrollStopLabel: "ON TOUR", narrationHint: "Invite fans to experience it live.", audioCue: "Stripped back instrumental" },
      { phase: "Pre-Save / Stream", durationSec: 3, cameraMove: "Static iconic cover frame", visualFocus: "Spotify / Apple Music / Tickets links", scrollStopLabel: "STREAM EVERYWHERE", narrationHint: "Minimal direct CTA.", audioCue: "Reverb tail fade" },
    ],
  },
  "healthcare-trust": {
    domain: "healthcare-trust",
    label: "Healthcare / Wellness Clinic",
    designMode: "anti-ai-slop",
    visualDirection: {
      palette: ["#FFFFFF", "#0F172A", "#0D9488", "#F0FDFA"],
      typography: "Calm, high-legibility humanist sans with generous line height",
      layoutArchitecture: "Reassuring hero with clear appointment CTA, clinician bios, services directory, insurance/FAQ, accessible navigation",
      motionFeel: "Calm, minimal transitions honoring reduced-motion by default",
      mediaStyle: "Bright natural-light photography of real clinical spaces and welcoming staff",
      avoid: ["Dark brutalist themes", "Aggressive sales countdowns", "Low-contrast pastel text"],
    },
    storyArcBeats: [
      { phase: "Hook — Warm Welcome", durationSec: 4, cameraMove: "Gentle steady glide through sunlit reception", visualFocus: "Friendly welcoming care team", scrollStopLabel: "CARE YOU TRUST", narrationHint: "Calm, reassuring tone emphasizing human care.", audioCue: "Soft acoustic guitar / piano" },
      { phase: "Expertise & Clarity", durationSec: 6, cameraMove: "Calm medium shot of clinician explaining care plan", visualFocus: "Clear communication and modern clean facilities", scrollStopLabel: "EXPERT TEAM", narrationHint: "Highlight credentials, patience, and personalized care.", audioCue: "Warm ambient strings" },
      { phase: "Easy Booking", durationSec: 4, cameraMove: "Gentle frame on phone booking confirmation", visualFocus: "Simple appointment scheduling & location clarity", scrollStopLabel: "BOOK A VISIT", narrationHint: "Make the next step effortless.", audioCue: "Gentle resolving chord" },
    ],
  },
  "editorial-portfolio": {
    domain: "editorial-portfolio",
    label: "Creative / Editorial Portfolio",
    designMode: "anti-ai-slop",
    visualDirection: {
      palette: ["#FAF9F6", "#111111", "#2563EB", "#E5E5E5"],
      typography: "Distinctive editorial serif or neo-grotesque with strong scale contrast",
      layoutArchitecture: "Asymmetric index of selected works, rich case-study narrative pages, concise bio, direct inquiry link",
      motionFeel: "Subtle hover image previews, crisp scroll reveals, restrained choreography",
      mediaStyle: "High-res authentic project artifacts with generous breathing room",
      avoid: ["Cookie-cutter bento clutter", "Overused neon gradients", "Skill-bar percentages"],
    },
    storyArcBeats: [
      { phase: "Hook — Signature Craft", durationSec: 4, cameraMove: "Slow pan across flagship project detail", visualFocus: "Craftsmanship and typographic precision", scrollStopLabel: "SELECTED WORK", narrationHint: "Lead with clarity of point of view.", audioCue: "Subtle minimal ambient tone" },
      { phase: "Process & Outcome", durationSec: 6, cameraMove: "Smooth cross-fade between sketches and shipped product", visualFocus: "Problem -> iteration -> measurable outcome", scrollStopLabel: "THE PROCESS", narrationHint: "Focus on decisions that mattered.", audioCue: "Soft rhythmic tick" },
      { phase: "Inquiry CTA", durationSec: 4, cameraMove: "Clean static typographic end card", visualFocus: "Availability status and direct email", scrollStopLabel: "LET'S BUILD", narrationHint: "Warm, confident closing invitation.", audioCue: "Clean fade" },
    ],
  },
};

export function detectDomainFromText(text: string): DetectedDomain {
  const q = text.toLowerCase();
  if (/\b(voice\s*artist|voiceover|voice\s*over|narrat|dubbing|podcast|audio\s*reel|vocal)\b/.test(q)) return "voice-artist";
  if (/\b(gym|fitness|workout|crossfit|strength|bodybuild|personal\s*trainer|athletic|yoga)\b/.test(q)) return "gym-fitness";
  if (/\b(bike|motorcycle|motorbike|glamour|scooter|ducati|yamaha|honda|riding|exhaust|engine|moto)\b/.test(q)) return "motorcycle-bike";
  if (/\b(music|album|singer|rapper|dj|concert|track|band|hip[\s-]?hop|artist\s*release)\b/.test(q)) return "music-artist";
  if (/\b(clinic|hospital|dental|doctor|health|medical|therapy|patient|wellness)\b/.test(q)) return "healthcare-trust";
  if (/\b(saas|api|developer|software|dashboard|platform|b2b|startup|cloud|cli)\b/.test(q)) return "saas-tech";
  if (/\b(product|watch|shoe|sneaker|bottle|headphone|camera|perfume|ecommerce|e-commerce|gadget|store)\b/.test(q)) return "physical-product";
  return "editorial-portfolio";
}

export function getDomainProfile(text: string, overrideDomain?: DetectedDomain): DomainProfile {
  const domain = overrideDomain ?? detectDomainFromText(text);
  return DOMAIN_PROFILES[domain];
}

export function generateVideoStoryScript(params: {
  brief: string;
  brandName?: string;
  domain?: DetectedDomain;
  totalDurationSec?: number;
  targetRatios?: string[];
  tone?: string;
  verifiedFacts?: string[];
}) {
  const profile = getDomainProfile(params.brief, params.domain);
  const brand = params.brandName || "Your Brand";
  const targetRatios = params.targetRatios?.length ? params.targetRatios : ["16:9", "9:16"];
  const rawTotal = profile.storyArcBeats.reduce((sum, b) => sum + b.durationSec, 0);
  const desiredTotal = Math.max(profile.storyArcBeats.length, Math.round(params.totalDurationSec ?? rawTotal));

  // P3: Exact integer duration distribution so sum(durationSec) === desiredTotal
  const rawScaled = profile.storyArcBeats.map((b) => (b.durationSec / rawTotal) * desiredTotal);
  const durations = rawScaled.map((v) => Math.max(1, Math.floor(v)));
  let remainder = desiredTotal - durations.reduce((a, b) => a + b, 0);
  const order = rawScaled
    .map((v, idx) => ({ idx, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  let ptr = 0;
  while (remainder > 0) {
    durations[order[ptr % order.length].idx] += 1;
    remainder -= 1;
    ptr += 1;
  }
  while (remainder < 0) {
    const pick = durations.findIndex((d) => d > 1);
    if (pick === -1) break;
    durations[pick] -= 1;
    remainder += 1;
  }

  // P4 & P5: Actual speakable narration lines without invented product claims
  const speakableTemplates: Record<DetectedDomain, string[]> = {
    "voice-artist": [
      `Every story begins before the picture moves. It begins with ${brand}.`,
      `From calm storytelling to bold commercial energy, one voice adapts to your message.`,
      `Recorded cleanly, delivered clearly, and ready for the screen.`,
      `Ready to bring your script to life? Book a session with ${brand}.`,
    ],
    "gym-fitness": [
      `Show up. Breathe in. This is where ${brand} begins.`,
      `Focused sessions, real coaching, and steady progress every time you step on the floor.`,
      `Built around consistency, safe form, and measurable effort.`,
      `Start your next chapter at ${brand}.`,
    ],
    "motorcycle-bike": [
      `Meet ${brand} — built to own the open road.`,
      `Engineered around responsive control and unmistakable presence.`,
      `Balanced stopping confidence and effortless riding posture on every turn.`,
      `Choose the finish that fits your style and ride with confidence.`,
      `Experience ${brand} in person. Book your ride today.`,
    ],
    "physical-product": [
      `Take a closer look at ${brand}.`,
      `Designed for everyday use with clean lines and thoughtful detail.`,
      `Available in curated finishes to match your setup.`,
      `Explore ${brand} today.`,
    ],
    "saas-tech": [
      `Less friction. More focus. Welcome to ${brand}.`,
      `Move from idea to execution in one streamlined workspace.`,
      `Built to keep your team aligned as you grow.`,
      `Try ${brand} and see how smoothly your workflow runs.`,
    ],
    "music-artist": [
      `Turn the lights down. Let ${brand} take over.`,
      `Feel the rhythm build from the very first beat.`,
      `New music, real energy, live on stage.`,
      `Stream ${brand} wherever you listen.`,
    ],
    "healthcare-trust": [
      `Thoughtful care starts with listening. Welcome to ${brand}.`,
      `Clear guidance, experienced professionals, and a calm space for every visit.`,
      `Scheduling your visit with ${brand} is simple.`,
    ],
    "editorial-portfolio": [
      `Selected work crafted with intention — ${brand}.`,
      `Every detail shaped through research, iteration, and care.`,
      `Have a project in mind? Let's talk.`,
    ],
  };
  const narrationLines = speakableTemplates[profile.domain];
  const verifiedFacts = params.verifiedFacts?.filter(Boolean) ?? [];
  const WORDS_PER_SEC = 2.4;

  const trimToWordBudget = (text: string, maxWords: number): string => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) return words.join(" ");
    const sliced = words.slice(0, maxWords).join(" ").replace(/[,;:\-]+$/, "");
    return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
  };

  let cursor = 0;
  const scenes = profile.storyArcBeats.map((beat, idx) => {
    const durationSec = durations[idx];
    const startSec = cursor;
    cursor += durationSec;
    const targetWordBudget = Math.max(3, Math.floor(durationSec * WORDS_PER_SEC));
    const factLine = verifiedFacts[idx] ? ` ${verifiedFacts[idx]}.` : "";
    const rawVoiceover = `${narrationLines[idx] ?? narrationLines[narrationLines.length - 1]}${factLine}`;
    const voiceoverScript = trimToWordBudget(rawVoiceover, targetWordBudget);
    const estimatedWords = voiceoverScript.trim().split(/\s+/).filter(Boolean).length;
    return {
      sceneNumber: idx + 1,
      timeRange: `${startSec}s–${cursor}s`,
      durationSec,
      targetWordBudget,
      estimatedWords,
      phase: beat.phase,
      cameraMove: beat.cameraMove,
      visualPrompt: `${brand} (${profile.label}): ${beat.visualFocus}. Style: ${profile.visualDirection.mediaStyle}. Show only verified product appearance and avoid fabricated badges or specs.`,
      scrollStopTitle: beat.scrollStopLabel,
      voiceoverScript,
      audioCue: beat.audioCue,
      aspectRatioSafeNote: `Frame key subject in center 60% safe zone for ${targetRatios.join(" & ")}.`,
    };
  });

  return {
    detectedDomain: profile.domain,
    domainLabel: profile.label,
    recommendedDesignMode: profile.designMode,
    brandName: brand,
    requestedDurationSec: params.totalDurationSec ?? rawTotal,
    totalDurationSec: cursor,
    targetRatios,
    verifiedFactsUsed: verifiedFacts,
    factSafetyNote: verifiedFacts.length > 0
      ? "Narration incorporates only caller-supplied verifiedFacts."
      : "No product-specific specs were provided; narration avoids unverified feature or performance claims.",
    visualDirection: profile.visualDirection,
    continuityRules: [
      "Generate a locked master reference keyframe before animating video clips.",
      "Do not change model, color, wardrobe, or environment across adjacent scenes.",
      "Avoid baked-in AI text inside generated video; overlay crisp HTML/CSS scroll-stop typography instead.",
      "Export MP4 with H.264 + yuv420p + -movflags +faststart for guaranteed mobile playback.",
    ],
    scenes,
  };
}
