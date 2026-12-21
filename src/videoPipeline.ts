export interface GeneratorLimit {
  id: string;
  name: string;
  type: "video-gen" | "video-outpaint" | "image-keyframe";
  maxClipSeconds: number;
  resolutions: string[];
  aspectRatios: string[];
  imageToVideo: boolean;
  startEndFrame: boolean;
  freeTierQuota: string;
  watermarkOnFree: boolean;
  automationNotes: string;
  recommendedRole: string;
}

export const GENERATOR_LIMITS: Record<string, GeneratorLimit> = {
  "gemini-veo": {
    id: "gemini-veo",
    name: "Google Gemini (Veo)",
    type: "video-gen",
    maxClipSeconds: 8,
    resolutions: ["1280x720"],
    aspectRatios: ["16:9", "9:16"],
    imageToVideo: true,
    startEndFrame: true,
    freeTierQuota: "~3 generations per cooldown window on Free/Plus; higher on AI Pro; ~30s extend cap per chat.",
    watermarkOnFree: false,
    automationNotes: "Keep one chat/account per sequence to preserve continuity; download each clip immediately.",
    recommendedRole: "Primary 16:9 & 9:16 keyframe-to-video animation when chained last-frame -> first-frame.",
  },
  "google-flow": {
    id: "google-flow",
    name: "Google Flow",
    type: "video-gen",
    maxClipSeconds: 8,
    resolutions: ["1280x720", "1080p"],
    aspectRatios: ["16:9", "9:16"],
    imageToVideo: true,
    startEndFrame: true,
    freeTierQuota: "Free still-image expand; ~24 credits per 8s image-to-video; 4s Extend.",
    watermarkOnFree: false,
    automationNotes: "Cannot outpaint an already-rendered uploaded video (Edit re-renders 16:9). Outpaint STILLS first, then animate.",
    recommendedRole: "Best for still keyframe outpainting (16:9 + 9:16) and 4s ending extensions.",
  },
  "ltx-video-pixazo": {
    id: "ltx-video-pixazo",
    name: "LTX Video 2.5 (Pixazo Free)",
    type: "video-gen",
    maxClipSeconds: 5,
    resolutions: ["720p"],
    aspectRatios: ["16:9", "9:16"],
    imageToVideo: true,
    startEndFrame: false,
    freeTierQuota: "Free tier via Pixazo Gateway (async polling).",
    watermarkOnFree: false,
    automationNotes: "5s hard cap per segment; always chain last frame via ffmpeg for >5s sequences.",
    recommendedRole: "API-automated 5s B-roll or chained segments.",
  },
  "videoexpander-ai": {
    id: "videoexpander-ai",
    name: "videoexpander.ai",
    type: "video-outpaint",
    maxClipSeconds: 5,
    resolutions: ["720x1280"],
    aspectRatios: ["9:16", "16:9"],
    imageToVideo: false,
    startEndFrame: false,
    freeTierQuota: "First 5s per job; ~5 jobs/week per device.",
    watermarkOnFree: false,
    automationNotes: "Quotas are tied to device + account. Never mix its clean 720x1280 output with lower-res watermarked tools.",
    recommendedRole: "Emergency repair only if 9:16 keyframes were skipped; avoid by rendering 9:16 from keyframes up front.",
  },
  "magic-hour": {
    id: "magic-hour",
    name: "Magic Hour",
    type: "video-outpaint",
    maxClipSeconds: 5,
    resolutions: ["480x854"],
    aspectRatios: ["9:16"],
    imageToVideo: true,
    startEndFrame: false,
    freeTierQuota: "3 free jobs/day.",
    watermarkOnFree: true,
    automationNotes: "Adds watermark and lower 480x854 resolution on free tier. Never cover or crop watermarks.",
    recommendedRole: "Not recommended for production hero videos due to watermark & 480p cap.",
  },
  "pixverse": {
    id: "pixverse",
    name: "PixVerse Video Expand",
    type: "video-outpaint",
    maxClipSeconds: 5,
    resolutions: ["720p"],
    aspectRatios: ["9:16", "16:9"],
    imageToVideo: true,
    startEndFrame: false,
    freeTierQuota: "60 credits/day free; Video Expand costs ~96-108 credits/job (cannot run on free).",
    watermarkOnFree: true,
    automationNotes: "Always compute jobs/day = daily_free_credits / credits_per_job BEFORE committing.",
    recommendedRole: "Skip on free-only budgets.",
  },
};

export interface StoryboardShotInput {
  name: string;
  durationSec: number;
  cameraMove: string;
  productDetail: string;
  scrollStopTitle: string;
  scrollStopSubtitle?: string;
}

export function buildPromoStoryboard(input: {
  productName: string;
  exactModel: string;
  targetRatios: string[];
  fixedProductFacts: string[];
  allowTextOnVideo?: boolean;
  strictestClipMaxSec?: number;
  shots: StoryboardShotInput[];
}) {
  const maxClip = input.strictestClipMaxSec ?? 5;
  const allowText = input.allowTextOnVideo ?? false;
  let runningTime = 0;

  const timeline = input.shots.map((s, idx) => {
    const startSec = Number(runningTime.toFixed(2));
    const endSec = Number((runningTime + s.durationSec).toFixed(2));
    const stopSec = Number((startSec + Math.min(s.durationSec * 0.65, s.durationSec - 0.5)).toFixed(2));
    runningTime = endSec;
    const segmentsNeeded = Math.ceil(s.durationSec / maxClip);

    return {
      shotNumber: idx + 1,
      name: s.name,
      startSec,
      endSec,
      scrollStopSec: stopSec,
      durationSec: s.durationSec,
      segmentsNeeded,
      cameraMove: s.cameraMove,
      productDetail: s.productDetail,
      htmlOverlayOnly: {
        title: s.scrollStopTitle,
        subtitle: s.scrollStopSubtitle ?? "",
        burnIntoVideo: allowText,
      },
      promptTemplate: [
        `Photorealistic commercial shot of ${input.productName} (${input.exactModel}).`,
        `Action/Camera: ${s.cameraMove}. Focus on: ${s.productDetail}.`,
        `Fixed product facts (must match reference photos): ${input.fixedProductFacts.join("; ")}.`,
        allowText ? "" : "NO on-screen text, NO watermarks, NO logos burned into video frames.",
      ]
        .filter(Boolean)
        .join(" "),
    };
  });

  return {
    pipelineStrategy: "KEYFRAME-FIRST MULTI-RATIO (Recommended Option A)",
    targetRatios: input.targetRatios,
    totalDurationSec: Number(runningTime.toFixed(2)),
    splitGridSec: maxClip,
    consistencySheet: {
      productName: input.productName,
      exactModel: input.exactModel,
      fixedProductFacts: input.fixedProductFacts,
      continuityRule: "Use 1 account/chat lineage. Start clip N+1 from extracted last frame of clip N.",
      onScreenTextRule: allowText
        ? "Owner explicitly requested on-screen text."
        : "Keep video 100% text-free; render all titles/specs in HTML/CSS overlays.",
    },
    preFlightChecklist: [
      "Attach 2-4 real product reference photos to every keyframe prompt.",
      `Outpaint every approved keyframe still to ALL target ratios (${input.targetRatios.join(", ")}) BEFORE animating.`,
      `Run a 1-clip end-to-end test (generate -> download -> ffmpeg -> play on real phone) before batch generation.`,
      "Verify fixed facts (engine cylinder count, tank lettering, colorways) on keyframes before video animation.",
    ],
    timeline,
    scrollStopsJson: timeline.map((t) => ({
      time: t.scrollStopSec,
      title: t.htmlOverlayOnly.title,
      subtitle: t.htmlOverlayOnly.subtitle,
    })),
  };
}

export function buildFfmpegCommands(input: {
  operation: "stitch_xfade" | "blur_fill_916" | "extract_frame" | "probe_video";
  inputs: string[];
  output?: string;
  xfadeDurationSec?: number;
  clipDurationSec?: number;
  timestampSec?: number;
}) {
  const out = input.output ?? "out.mp4";
  if (input.operation === "probe_video") {
    const file = input.inputs[0] ?? "input.mp4";
    return {
      operation: input.operation,
      command: `ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,duration -of json "${file}"`,
      notes: ["Verify pix_fmt is yuv420p and codec_name is h264 for universal phone & browser playback."],
    };
  }

  if (input.operation === "extract_frame") {
    const file = input.inputs[0] ?? "clip.mp4";
    const ts = input.timestampSec ?? 0;
    const imgOut = input.output ?? "frame.png";
    return {
      operation: input.operation,
      command: `ffmpeg -y -ss ${ts} -i "${file}" -frames:v 1 -q:v 2 "${imgOut}"`,
      lastFrameCommand: `ffmpeg -y -sseof -0.1 -i "${file}" -update 1 -frames:v 1 "${imgOut}"`,
      notes: ["Use lastFrameCommand to chain clip N -> clip N+1 seamlessly."],
    };
  }

  if (input.operation === "blur_fill_916") {
    const file = input.inputs[0] ?? "hero-16x9.mp4";
    return {
      operation: input.operation,
      command: `ffmpeg -y -i "${file}" -filter_complex "[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=20[bg];[0:v]scale=720:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p[v]" -map "[v]" -map 0:a? -c:v libx264 -profile:v main -movflags +faststart "${out}"`,
      notes: [
        "Converts 16:9 video to 9:16 mobile portrait with a blurred background fill (zero AI credits).",
        "Enforces yuv420p, H.264 Main, and +faststart for instant mobile streaming.",
      ],
    };
  }

  const a = input.inputs[0] ?? "a.mp4";
  const b = input.inputs[1] ?? "b.mp4";
  const fade = input.xfadeDurationSec ?? 0.4;
  const dur = input.clipDurationSec ?? 8.0;
  const offset = Math.max(0.1, Number((dur - fade).toFixed(2)));
  return {
    operation: "stitch_xfade",
    command: `ffmpeg -y -i "${a}" -i "${b}" -filter_complex "[0:v][1:v]xfade=transition=fade:duration=${fade}:offset=${offset},format=yuv420p[v]" -map "[v]" -c:v libx264 -profile:v main -g 24 -movflags +faststart "${out}"`,
    notes: [
      "ALWAYS end filter_complex with format=yuv420p (ffmpeg xfade defaults to yuv444p which breaks phone playback).",
      "-g 24 ensures tight keyframe intervals for smooth scroll-seeking.",
      "-movflags +faststart places the moov atom at the start for fast web load.",
    ],
  };
}
