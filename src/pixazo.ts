import { DesignModeId, DESIGN_MODES } from "./modes.js";

export type FreePixazoModelId = "flux-1-schnell" | "sdxl-turbo" | "sd-1-5";

interface FreeModelConfig {
  id: FreePixazoModelId;
  label: string;
  endpoint: string;
  buildBody: (prompt: string, negativePrompt: string, width: number, height: number) => Record<string, unknown>;
}

// Strictly free-tier Pixazo endpoints only (https://www.pixazo.ai/api/free)
export const FREE_PIXAZO_MODELS: FreeModelConfig[] = [
  {
    id: "flux-1-schnell",
    label: "FLUX.1 Schnell (Free Tier)",
    endpoint: "https://gateway.pixazo.ai/flux-1-schnell/v1/getData",
    buildBody: (prompt, _neg, width, height) => ({
      prompt,
      num_steps: 4,
      width,
      height,
    }),
  },
  {
    id: "sdxl-turbo",
    label: "SDXL Turbo (Free Tier)",
    endpoint: "https://gateway.pixazo.ai/sdxlTurbo/v2/getData",
    buildBody: (prompt, negativePrompt, width, height) => ({
      prompt,
      negative_prompt: negativePrompt,
      width,
      height,
      num_inference_steps: 4,
    }),
  },
  {
    id: "sd-1-5",
    label: "Stable Diffusion 1.5 (Free Tier)",
    endpoint: "https://gateway.pixazo.ai/sd-1-5/v1/getData",
    buildBody: (prompt, negativePrompt, width, height) => ({
      prompt,
      negative_prompt: negativePrompt,
      width: Math.min(width, 768),
      height: Math.min(height, 768),
    }),
  },
];

export interface ModelAttempt {
  model: FreePixazoModelId;
  status: "success" | "failed";
  durationMs: number;
  error?: string;
}

export interface PixazoGenerationResult {
  success: boolean;
  modelUsed?: FreePixazoModelId;
  imageUrl?: string;
  artDirectedPrompt: string;
  negativePrompt: string;
  attempts: ModelAttempt[];
  nativeBlendCode: {
    webCssHtml: string;
    androidCompose: string;
  };
  error?: string;
}

const ANTI_SLOP_NEGATIVE_PROMPT =
  "video game render, 3d game asset, CGI, Unreal Engine, Blender, Unity, concept art, digital illustration, anime, cartoon, plastic toy, neon purple cyan glow, oversaturated, cluttered background, watermark, text, typography, logo, blurry, lowres, generic sci-fi HUD, lens flare spam";

export function buildArtDirectedPrompt(subject: string, mode: DesignModeId): {
  prompt: string;
  negativePrompt: string;
} {
  const modeDirection: Record<DesignModeId, string> = {
    "anti-ai-slop":
      "Authentic DSLR editorial studio photograph, shot on Leica M11 50mm f/2.8, soft diffused natural daylight, clean off-white alabaster background (#FAFAFA), real physical material grain, minimal composition, zero CGI",
    "cinematic-scroll":
      "Authentic DSLR commercial product photograph, shot on Canon EOS R5 85mm f/2.8, physical studio softbox rim lighting on deep obsidian backdrop (#0B0B0F), real machined metal and polymer micro-texture, crisp silhouette centered in frame, zero CGI or game-render look, no text",
    "spatial-bento":
      "Authentic DSLR industrial design photograph on neutral warm-grey matte surface (#F7F7F8), Dieter Rams tactile aesthetic, natural studio shadow, real physical textures, zero 3D render look",
    "interactive-3d":
      "Authentic studio macro photograph of dark obsidian mineral and real optical glass on pure pitch-black void (#05070B), subtle icy cyan rim highlight, centered object",
  };

  return {
    prompt: `${subject.trim()}. ${modeDirection[mode]}.`,
    negativePrompt: ANTI_SLOP_NEGATIVE_PROMPT,
  };
}

export function generateNativeBlendSnippet(params: {
  imageUrl: string;
  mode: DesignModeId;
  altText: string;
}): { webCssHtml: string; androidCompose: string } {
  const spec = DESIGN_MODES[params.mode];
  const isLight = params.mode === "anti-ai-slop" || params.mode === "spatial-bento";
  const blendMode = isLight ? "multiply" : "screen";
  const bgColor = spec.surfaces.background;

  const webCssHtml = `<!-- Native Anti-Slop Blending Container (${params.mode}) -->
<div class="native-media-stage" style="
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  background: ${bgColor};
  border: 1px solid ${spec.surfaces.border};
">
  <img
    src="${params.imageUrl}"
    alt="${params.altText.replace(/"/g, "&quot;")}"
    loading="lazy"
    style="
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      mix-blend-mode: ${blendMode};
      -webkit-mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, #000 58%, transparent 100%);
      mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, #000 58%, transparent 100%);
      filter: contrast(1.03) saturate(0.92);
    "
  />
  <!-- Subtle edge vignette + unified surface tint -->
  <div aria-hidden="true" style="
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(circle at 50% 50%, transparent 55%, ${bgColor} 100%);
  "></div>
</div>`;

  const androidCompose = `// Native Compose Edge-Feathered Blend (${params.mode})
Box(
    modifier = Modifier
        .fillMaxWidth()
        .aspectRatio(16f / 10f)
        .clip(RoundedCornerShape(16.dp))
        .background(Color(${isLight ? "0xFFFAFAFA" : "0xFF0B0B0F"}))
) {
    AsyncImage(
        model = "${params.imageUrl}",
        contentDescription = "${params.altText.replace(/"/g, '\\"')}",
        contentScale = ContentScale.Crop,
        modifier = Modifier
            .fillMaxSize()
            .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            .drawWithContent {
                drawContent()
                drawRect(
                    brush = Brush.radialGradient(
                        0.55f to Color.Black,
                        1.0f to Color.Transparent
                    ),
                    blendMode = BlendMode.DstIn
                )
            }
    )
}`;

  return { webCssHtml, androidCompose };
}

function extractImageUrl(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const obj = data as Record<string, unknown>;

  const directKeys = ["output", "image_url", "imageUrl", "url", "result"];
  for (const k of directKeys) {
    if (typeof obj[k] === "string" && obj[k].startsWith("http")) {
      return obj[k] as string;
    }
  }

  if (Array.isArray(obj.output) && typeof obj.output[0] === "string") {
    return obj.output[0];
  }
  if (Array.isArray(obj.images) && typeof obj.images[0] === "string") {
    return obj.images[0];
  }
  if (Array.isArray(obj.data) && obj.data[0] && typeof (obj.data[0] as Record<string, unknown>).url === "string") {
    return (obj.data[0] as Record<string, unknown>).url as string;
  }
  return undefined;
}

async function pollPixazoStatus(
  requestId: string,
  apiKey: string,
  timeoutMs = 20000
): Promise<string | undefined> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 1500));
    const res = await fetch(
      `https://gateway.pixazo.ai/v2/requests/status/${encodeURIComponent(requestId)}`,
      {
        headers: {
          "Ocp-Apim-Subscription-Key": apiKey,
          "Cache-Control": "no-cache",
        },
      }
    );
    if (!res.ok) continue;
    const json = (await res.json()) as Record<string, unknown>;
    const url = extractImageUrl(json);
    if (url) return url;
    if (json.status === "failed" || json.status === "error") {
      throw new Error(`Async job failed: ${JSON.stringify(json)}`);
    }
  }
  return undefined;
}

export async function generatePixazoAssetWithFallback(params: {
  subject: string;
  mode: DesignModeId;
  preferredModel?: FreePixazoModelId;
  width?: number;
  height?: number;
  apiKey?: string;
}): Promise<PixazoGenerationResult> {
  const apiKey = params.apiKey || process.env.PIXAZO_API_KEY;
  const { prompt, negativePrompt } = buildArtDirectedPrompt(params.subject, params.mode);
  const width = params.width ?? 1024;
  const height = params.height ?? 1024;
  const attempts: ModelAttempt[] = [];

  if (!apiKey) {
    return {
      success: false,
      artDirectedPrompt: prompt,
      negativePrompt,
      attempts,
      nativeBlendCode: generateNativeBlendSnippet({
        imageUrl: "https://example.com/placeholder-asset.webp",
        mode: params.mode,
        altText: params.subject,
      }),
      error: "Missing PIXAZO_API_KEY environment variable.",
    };
  }

  // Order fallback chain with preferred free model first
  const orderedModels = params.preferredModel
    ? [
        ...FREE_PIXAZO_MODELS.filter((m) => m.id === params.preferredModel),
        ...FREE_PIXAZO_MODELS.filter((m) => m.id !== params.preferredModel),
      ]
    : FREE_PIXAZO_MODELS;

  for (const model of orderedModels) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch(model.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
          "Ocp-Apim-Subscription-Key": apiKey,
        },
        body: JSON.stringify(model.buildBody(prompt, negativePrompt, width, height)),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        attempts.push({
          model: model.id,
          status: "failed",
          durationMs: Date.now() - started,
          error: `HTTP ${response.status}: ${errText.slice(0, 200)}`,
        });
        continue;
      }

      const json = (await response.json()) as Record<string, unknown>;
      let imageUrl = extractImageUrl(json);

      if (!imageUrl && typeof json.request_id === "string") {
        imageUrl = await pollPixazoStatus(json.request_id, apiKey);
      }

      if (!imageUrl) {
        attempts.push({
          model: model.id,
          status: "failed",
          durationMs: Date.now() - started,
          error: `No image URL returned in response: ${JSON.stringify(json).slice(0, 200)}`,
        });
        continue;
      }

      attempts.push({
        model: model.id,
        status: "success",
        durationMs: Date.now() - started,
      });

      return {
        success: true,
        modelUsed: model.id,
        imageUrl,
        artDirectedPrompt: prompt,
        negativePrompt,
        attempts,
        nativeBlendCode: generateNativeBlendSnippet({
          imageUrl,
          mode: params.mode,
          altText: params.subject,
        }),
      };
    } catch (err) {
      clearTimeout(timer);
      attempts.push({
        model: model.id,
        status: "failed",
        durationMs: Date.now() - started,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    success: false,
    artDirectedPrompt: prompt,
    negativePrompt,
    attempts,
    nativeBlendCode: generateNativeBlendSnippet({
      imageUrl: "https://example.com/fallback-placeholder.webp",
      mode: params.mode,
      altText: params.subject,
    }),
    error: "All free-tier Pixazo models failed or timed out. See attempts trace.",
  };
}

export interface ChainedVideoSegmentPlan {
  segmentIndex: number;
  durationSec: 5;
  prompt: string;
  preserveLastFrameAsNextStart: boolean;
}

export function buildChainedLtxVideoPlan(params: {
  prompts: string[];
  mode: DesignModeId;
}): {
  provider: string;
  maxSegmentDurationSec: number;
  totalDurationSec: number;
  ffmpegLastFrameCommand: string;
  ffmpegConcatCommand: string;
  segments: ChainedVideoSegmentPlan[];
} {
  const segments: ChainedVideoSegmentPlan[] = params.prompts.map((p, idx) => ({
    segmentIndex: idx + 1,
    durationSec: 5,
    prompt: buildArtDirectedPrompt(p, params.mode).prompt,
    preserveLastFrameAsNextStart: idx < params.prompts.length - 1,
  }));

  return {
    provider: "Pixazo LTX-Video (5s per segment, frame-preserved chaining)",
    maxSegmentDurationSec: 5,
    totalDurationSec: segments.length * 5,
    ffmpegLastFrameCommand:
      "ffmpeg -sseof -0.08 -i seg_N.mp4 -frames:v 1 -q:v 2 seg_N_lastframe.jpg",
    ffmpegConcatCommand:
      'ffmpeg -f concat -safe 0 -i segments.txt -c:v libx264 -pix_fmt yuv420p -movflags +faststart chained_master.mp4',
    segments,
  };
}

export interface LtxVideoResult {
  success: boolean;
  provider?: "pixazo-ltx" | "huggingface-ltx-video-distilled";
  requestId?: string;
  videoUrl?: string;
  localPath?: string;
  artDirectedPrompt: string;
  httpStatus?: number;
  error?: string;
}

async function generateViaHuggingFaceLtx(
  prompt: string
): Promise<{ success: boolean; localPath?: string; error?: string }> {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const execFileAsync = promisify(execFile);

  const safePrompt = JSON.stringify(prompt);
  const py = `
import json, shutil, tempfile, os
from gradio_client import Client
hf_tok = os.environ.get('HF_TOKEN')
c = Client('Lightricks/ltx-video-distilled', token=hf_tok) if hf_tok else Client('Lightricks/ltx-video-distilled')
res = c.predict(
    prompt=${safePrompt},
    negative_prompt='worst quality, inconsistent motion, blurry, jittery, distorted, static',
    input_image_filepath=None,
    input_video_filepath=None,
    height_ui=512,
    width_ui=896,
    mode='text-to-video',
    duration_ui=5,
    ui_frames_to_use=9,
    seed_ui=42,
    randomize_seed=True,
    ui_guidance_scale=1.0,
    improve_texture_flag=True,
    api_name='/text_to_video'
)
out = os.path.join(tempfile.gettempdir(), 'hf_ltx_video.mp4')
shutil.copy(res[0]['video'], out)
print(json.dumps({'path': out}))
`;

  try {
    const { stdout } = await execFileAsync("python", ["-c", py], { timeout: 120000 });
    const lastLine = stdout.trim().split("\n").pop() || "{}";
    const parsed = JSON.parse(lastLine) as { path?: string };
    if (parsed.path) return { success: true, localPath: parsed.path };
    return { success: false, error: `Unexpected HF output: ${stdout}` };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function generateLtxVideo(params: {
  subject: string;
  mode: DesignModeId;
  apiKey?: string;
  pollTimeoutMs?: number;
}): Promise<LtxVideoResult> {
  const apiKey = params.apiKey || process.env.PIXAZO_API_KEY;
  const { prompt } = buildArtDirectedPrompt(params.subject, params.mode);

  // 1. Try Pixazo LTX Video 2.5 if key is present
  if (apiKey) {
    try {
      const submitRes = await fetch("https://gateway.pixazo.ai/ltx-video/v1/text-to-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Ocp-Apim-Subscription-Key": apiKey,
        },
        body: JSON.stringify({ prompt }),
      });

      if (submitRes.ok) {
        const submitJson = (await submitRes.json()) as {
          request_id?: string;
          polling_url?: string;
        };
        const requestId = submitJson.request_id;
        const pollUrl =
          submitJson.polling_url ||
          (requestId
            ? `https://gateway.pixazo.ai/v2/requests/status/${encodeURIComponent(requestId)}`
            : undefined);

        if (pollUrl) {
          const deadline = Date.now() + (params.pollTimeoutMs ?? 120000);
          while (Date.now() < deadline) {
            await new Promise((r) => setTimeout(r, 4000));
            const pollRes = await fetch(pollUrl, {
              headers: { "Ocp-Apim-Subscription-Key": apiKey },
            });
            if (!pollRes.ok) continue;
            const pollJson = (await pollRes.json()) as Record<string, unknown>;
            const output = pollJson.output as Record<string, unknown> | undefined;
            const mediaArr =
              (output?.media_url as string[] | undefined) ||
              (pollJson.media_url as string[] | undefined);
            if (Array.isArray(mediaArr) && mediaArr[0]) {
              return {
                success: true,
                provider: "pixazo-ltx",
                requestId,
                videoUrl: mediaArr[0],
                artDirectedPrompt: prompt,
              };
            }
            if (pollJson.status === "FAILED" || pollJson.status === "failed") {
              break;
            }
          }
        }
      }
    } catch {
      // Fall through to free Hugging Face LTX-Video Space
    }
  }

  // 2. Automatic Free Fallback: Hugging Face Lightricks/ltx-video-distilled Space
  const hfResult = await generateViaHuggingFaceLtx(prompt);
  if (hfResult.success) {
    return {
      success: true,
      provider: "huggingface-ltx-video-distilled",
      localPath: hfResult.localPath,
      artDirectedPrompt: prompt,
    };
  }

  return {
    success: false,
    artDirectedPrompt: prompt,
    error: `Both Pixazo LTX and Hugging Face LTX fallback failed: ${hfResult.error}`,
  };
}

