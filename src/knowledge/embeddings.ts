import crypto from "node:crypto";

export interface EmbeddingResult {
  vector: Float32Array;
  modelId: string;
  dimensions: number;
  provider: "transformers-local" | "remote-api" | "lexical-semantic-fallback";
  fallbackUsed: boolean;
}

export function getActiveEmbeddingConfig(): {
  configuredProvider: string;
  modelId: string;
} {
  const provider = (process.env.UIUX_EMBEDDING_PROVIDER || "auto").toLowerCase();
  if (provider === "remote") {
    return {
      configuredProvider: "remote-api",
      modelId: process.env.UIUX_EMBEDDING_MODEL || "text-embedding-3-small",
    };
  }
  if (provider === "transformers") {
    return {
      configuredProvider: "transformers-local",
      modelId: process.env.UIUX_LOCAL_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2",
    };
  }
  return {
    configuredProvider: "lexical-semantic-fallback",
    modelId: "lexical-semantic-v2.1-128d",
  };
}

let cachedExtractor: ((text: string, opts: Record<string, unknown>) => Promise<any>) | null = null;
let transformersLoadFailed = false;

/**
 * Semantic concept synonym expansion for zero-latency fallback when neural model is disabled or offline.
 */
const CONCEPT_EXPANSIONS: Record<string, string[]> = {
  accessibility: ["a11y", "wcag", "screenreader", "aria", "contrast", "keyboard", "focus"],
  contrast: ["luminance", "wcag", "readability", "legibility", "color"],
  mobile: ["touch", "tap", "responsive", "portrait", "viewport", "smartphone"],
  scroll: ["scrolltrigger", "parallax", "scrubber", "lenis", "timeline", "chapter"],
  webgl: ["threejs", "shader", "glsl", "canvas", "gpu", "3d", "r3f", "context"],
  performance: ["fps", "lcp", "cls", "dpr", "bundle", "faststart", "compositor"],
  video: ["mp4", "ffmpeg", "yuv420p", "yuv444p", "h264", "keyframe", "codec"],
  cleanup: ["dispose", "memory", "leak", "unmount", "webglcontextlost"],
  typography: ["font", "tracking", "hierarchy", "scale", "heading"],
};

export function computeLexicalSemanticEmbedding(text: string, dim = 128): Float32Array {
  const vec = new Float32Array(dim);
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s:-]+/g, " ").trim();
  if (!normalized) return vec;

  const baseTokens = normalized.split(/\s+/).filter(Boolean);
  const features: Array<[string, number]> = [];

  for (let i = 0; i < baseTokens.length; i++) {
    const tok = baseTokens[i];
    features.push([`w:${tok}`, 1.6]);
    const syns = CONCEPT_EXPANSIONS[tok];
    if (syns) {
      for (const s of syns) features.push([`syn:${s}`, 0.85]);
    }
    if (i + 1 < baseTokens.length) {
      features.push([`b:${tok}_${baseTokens[i + 1]}`, 1.8]);
    }
    if (tok.length >= 4) {
      for (let c = 0; c <= tok.length - 3; c++) {
        features.push([`c:${tok.slice(c, c + 3)}`, 0.55]);
      }
    }
  }

  for (const [feat, weight] of features) {
    const digest = crypto.createHash("sha256").update(feat).digest();
    const idx = digest.readUInt16LE(0) % dim;
    const sign = (digest[2] & 1) === 0 ? 1 : -1;
    vec[idx] += sign * weight;
  }

  let norm = 0;
  for (let i = 0; i < dim; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < dim; i++) vec[i] /= norm;
  return vec;
}

/**
 * Generates semantic embeddings using:
 * 1. Remote OpenAI-compatible API if UIUX_EMBEDDING_PROVIDER=remote
 * 2. Local neural model (@huggingface/transformers Xenova/all-MiniLM-L6-v2, 384-d) if UIUX_EMBEDDING_PROVIDER=transformers
 * 3. Deterministic concept-expanded lexical-semantic fallback (128-d) otherwise
 */
export async function generateEmbedding(text: string): Promise<EmbeddingResult> {
  const provider = (process.env.UIUX_EMBEDDING_PROVIDER || "auto").toLowerCase();

  if (provider === "remote" && process.env.UIUX_EMBEDDING_URL && process.env.UIUX_EMBEDDING_API_KEY) {
    const model = process.env.UIUX_EMBEDDING_MODEL || "text-embedding-3-small";
    const res = await fetch(process.env.UIUX_EMBEDDING_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.UIUX_EMBEDDING_API_KEY}`,
      },
      body: JSON.stringify({ model, input: text }),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
      const arr = json.data?.[0]?.embedding;
      if (Array.isArray(arr) && arr.length > 0) {
        return {
          vector: Float32Array.from(arr),
          modelId: model,
          dimensions: arr.length,
          provider: "remote-api",
          fallbackUsed: false,
        };
      }
    }
  }

  if (provider === "transformers" && !transformersLoadFailed) {
    try {
      if (!cachedExtractor) {
        const { pipeline } = await import("@huggingface/transformers");
        cachedExtractor = await pipeline("feature-extraction", process.env.UIUX_LOCAL_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2");
      }
      const out = await cachedExtractor(text, { pooling: "mean", normalize: true });
      const vector = Float32Array.from(out.data as Iterable<number>);
      return {
        vector,
        modelId: process.env.UIUX_LOCAL_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2",
        dimensions: vector.length,
        provider: "transformers-local",
        fallbackUsed: false,
      };
    } catch {
      transformersLoadFailed = true;
    }
  }

  const vector = computeLexicalSemanticEmbedding(text, 128);
  return {
    vector,
    modelId: "lexical-semantic-v2.1-128d",
    dimensions: 128,
    provider: "lexical-semantic-fallback",
    fallbackUsed: provider !== "auto" && provider !== "lexical",
  };
}

export function chunkDocument(text: string, maxChars = 650, overlap = 100): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(clean.length, start + maxChars);
    if (end < clean.length) {
      const boundary = clean.lastIndexOf("\n", end);
      const sentenceEnd = clean.lastIndexOf(". ", end);
      const best = Math.max(boundary, sentenceEnd);
      if (best > start + maxChars * 0.45) {
        end = best + 1;
      }
    }
    const slice = clean.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}
