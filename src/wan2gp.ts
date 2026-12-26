export interface Wan2GpStatusResult {
  configured: boolean;
  gradioUrl?: string;
  reachable: boolean;
  httpStatus?: number;
  profileRecommended: number;
  resolutionRecommended: string;
  endpoints?: string[];
  error?: string;
}

export interface Wan2GpVideoJobPlan {
  gradioUrl: string;
  profile: number;
  resolution: string;
  prompt: string;
  negativePrompt: string;
  imagePath?: string;
  guidanceNote: string;
}

export function getWan2GpUrl(overrideUrl?: string): string | undefined {
  const url = overrideUrl || process.env.WAN2GP_GRADIO_URL;
  return url ? url.replace(/\/+$/, "") : undefined;
}

export async function checkWan2GpStatus(overrideUrl?: string): Promise<Wan2GpStatusResult> {
  const gradioUrl = getWan2GpUrl(overrideUrl);
  if (!gradioUrl) {
    return {
      configured: false,
      reachable: false,
      profileRecommended: 5,
      resolutionRecommended: "832x480 (16:9) or 480x832 (9:16)",
      error: "WAN2GP_GRADIO_URL is not set in MCP environment.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${gradioUrl}/config`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        configured: true,
        gradioUrl,
        reachable: false,
        httpStatus: res.status,
        profileRecommended: 5,
        resolutionRecommended: "832x480 (16:9) or 480x832 (9:16)",
        error: `Gradio /config returned HTTP ${res.status}. The Colab session may have disconnected.`,
      };
    }

    const json = (await res.json()) as {
      dependencies?: Array<{ api_name?: string | null }>;
    };
    const endpoints = (json.dependencies || [])
      .map((d) => d.api_name)
      .filter((name): name is string => typeof name === "string" && name.length > 0)
      .slice(0, 40);

    return {
      configured: true,
      gradioUrl,
      reachable: true,
      httpStatus: res.status,
      profileRecommended: 5,
      resolutionRecommended: "832x480 (16:9) or 480x832 (9:16)",
      endpoints,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      configured: true,
      gradioUrl,
      reachable: false,
      profileRecommended: 5,
      resolutionRecommended: "832x480 (16:9) or 480x832 (9:16)",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function buildWan2GpVideoJobPlan(params: {
  prompt: string;
  negativePrompt?: string;
  imagePath?: string;
  aspectRatio?: "16:9" | "9:16";
  overrideUrl?: string;
}): Wan2GpVideoJobPlan {
  const gradioUrl = getWan2GpUrl(params.overrideUrl) || "https://<your-colab-gradio-link>.gradio.live";
  const resolution = params.aspectRatio === "9:16" ? "480x832" : "832x480";
  return {
    gradioUrl,
    profile: 5,
    resolution,
    prompt: params.prompt,
    negativePrompt:
      params.negativePrompt ||
      "worst quality, blurry, jittery, distorted faces, text, watermark, logo, cartoon, lowres, oversaturated",
    imagePath: params.imagePath,
    guidanceNote:
      "Run in Wan2GP UI or via scripts/wan2gp_batch_generate.py using Profile 5 + distilled Q4/INT8 weights for Colab T4.",
  };
}
