#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  DESIGN_MODES,
  DesignModeId,
  buildDesignSystemSpec,
} from "./modes.js";
import { generateScaffold } from "./scaffolds.js";
import { auditUiCode } from "./auditor.js";
import {
  generatePixazoAssetWithFallback,
  generateNativeBlendSnippet,
  buildChainedLtxVideoPlan,
  generateLtxVideo,
  FREE_PIXAZO_MODELS,
} from "./pixazo.js";
import {
  GENERATOR_LIMITS,
  buildPromoStoryboard,
  buildFfmpegCommands,
} from "./videoPipeline.js";
import { selectWebsiteTemplate } from "./templates.js";

const ModeEnum = z.enum([
  "anti-ai-slop",
  "cinematic-scroll",
  "spatial-bento",
  "interactive-3d",
]);

const server = new McpServer({
  name: "universal-uiux-mcp",
  version: "1.0.0",
});

server.tool(
  "list_design_modes",
  "List all 4 UI/UX design modes (Anti-AI-Slop, Cinematic Scroll, Spatial Bento, Interactive 3D Touch-Reveal) for Web and Android.",
  {},
  async () => {
    const summary = Object.values(DESIGN_MODES).map((m) => ({
      id: m.id,
      name: m.name,
      tagline: m.tagline,
      references: m.references,
      idealFor: m.idealFor,
      keySurfaces: {
        background: m.surfaces.background,
        backgroundGradient: m.surfaces.backgroundGradient,
        defaultAccent: m.surfaces.defaultAccent,
      },
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
    };
  }
);

server.tool(
  "get_design_system",
  "Generate a complete UI/UX design system specification (color tokens, typography, spacing, motion, Web/Android architecture, and anti-AI-slop rules) for a chosen mode.",
  {
    mode: ModeEnum.describe("Design mode to use"),
    platform: z
      .enum(["web", "android", "both"])
      .default("both")
      .describe("Target platform"),
    brandName: z.string().optional().describe("Brand or app name"),
    accentColor: z
      .string()
      .optional()
      .describe("Optional hex accent color override, e.g. #18181B"),
    brandTone: z
      .string()
      .optional()
      .describe("Tone of voice and aesthetic direction"),
  },
  async ({ mode, platform, brandName, accentColor, brandTone }) => {
    const spec = buildDesignSystemSpec({
      mode,
      platform,
      brandName,
      accentColor,
      brandTone,
    });
    return {
      content: [{ type: "text", text: JSON.stringify(spec, null, 2) }],
    };
  }
);

server.tool(
  "generate_ui_scaffold",
  "Generate production-ready starter code for Web (HTML/CSS/JS or React) or Android (Jetpack Compose / AGSL) in any of the 4 design modes.",
  {
    mode: ModeEnum.describe("Design mode"),
    target: z
      .enum(["web-html", "web-react", "android-compose"])
      .describe("Target code output format"),
    brandName: z.string().optional().describe("Brand or app name"),
    accentColor: z.string().optional().describe("Hex accent color"),
  },
  async ({ mode, target, brandName, accentColor }) => {
    const scaffold = generateScaffold({ mode, target, brandName, accentColor });
    return {
      content: [
        {
          type: "text",
          text: [
            `# ${scaffold.filename} (${scaffold.mode} / ${scaffold.target})`,
            `Dependencies: ${scaffold.dependencies.length ? scaffold.dependencies.join(", ") : "None"}`,
            `Notes:\n${scaffold.notes.map((n) => `- ${n}`).join("\n")}`,
            `\n\`\`\`${target === "android-compose" ? "kotlin" : target === "web-react" ? "tsx" : "html"}\n${scaffold.code}\n\`\`\``,
          ].join("\n\n"),
        },
      ],
    };
  }
);

server.tool(
  "audit_ui_code",
  "Audit Web (HTML/CSS/React) or Android (Kotlin/Compose) UI code against Anti-AI-Slop rules and mode-specific performance/UX standards.",
  {
    code: z.string().min(10).describe("The UI source code to audit"),
    mode: ModeEnum.describe("Design mode to validate against"),
    platform: z.enum(["web", "android"]).describe("Platform of the code"),
  },
  async ({ code, mode, platform }) => {
    const result = auditUiCode({ code, mode, platform });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "generate_native_ai_asset",
  "Generate an art-directed, anti-AI-slop visual asset via Pixazo Free Tier API (flux-1-schnell -> sdxl-turbo -> sd-1-5 automatic fallback) and return native Web & Android blending code.",
  {
    subject: z
      .string()
      .min(3)
      .describe("What to generate, e.g. 'minimalist frosted glass audio speaker'"),
    mode: ModeEnum.describe("Design mode to art-direct and blend the asset for"),
    preferredModel: z
      .enum(["flux-1-schnell", "sdxl-turbo", "sd-1-5"])
      .optional()
      .describe("Optional preferred free-tier model to try first"),
    width: z.number().int().min(256).max(1024).default(1024).optional(),
    height: z.number().int().min(256).max(1024).default(1024).optional(),
  },
  async ({ subject, mode, preferredModel, width, height }) => {
    const result = await generatePixazoAssetWithFallback({
      subject,
      mode,
      preferredModel,
      width,
      height,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              freeTierModelsAvailable: FREE_PIXAZO_MODELS.map((m) => m.id),
              ...result,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "blend_ai_asset",
  "Generate Web CSS/HTML and Android Compose edge-feathering + surface-blending code so an AI-generated image blends natively into the UI without looking pasted-on.",
  {
    imageUrl: z.string().url().describe("URL of the generated image"),
    mode: ModeEnum.describe("Design mode surface to blend into"),
    altText: z.string().default("Editorial visual").describe("Accessible alt text"),
  },
  async ({ imageUrl, mode, altText }) => {
    const blended = generateNativeBlendSnippet({ imageUrl, mode, altText });
    return {
      content: [{ type: "text", text: JSON.stringify(blended, null, 2) }],
    };
  }
);

server.tool(
  "plan_chained_ltx_video",
  "Plan a multi-segment (>5s) LTX-Video sequence where each 5-second segment preserves its final frame via ffmpeg to seed the next segment seamlessly.",
  {
    prompts: z
      .array(z.string().min(3))
      .min(2)
      .max(8)
      .describe("Ordered list of 5-second scene prompts (e.g. racing start -> engine -> cockpit -> brakes)"),
    mode: ModeEnum.describe("Design mode for art direction"),
  },
  async ({ prompts, mode }) => {
    const plan = buildChainedLtxVideoPlan({ prompts, mode });
    return {
      content: [{ type: "text", text: JSON.stringify(plan, null, 2) }],
    };
  }
);

server.tool(
  "generate_ltx_video",
  "Generate a 5-second video using Pixazo LTX Video 2.5 (Free) via https://gateway.pixazo.ai/ltx-video/v1/text-to-video and poll until complete.",
  {
    subject: z.string().min(3).describe("Video scene description"),
    mode: ModeEnum.describe("Design mode for art direction"),
  },
  async ({ subject, mode }) => {
    const result = await generateLtxVideo({ subject, mode });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "tool_limits_lookup",
  "Return verified free/paid limits, max clip length, aspect ratios, watermarks, and automation caveats for AI video/image generators before starting generation.",
  {
    toolName: z
      .enum(["all", "gemini-veo", "google-flow", "ltx-video-pixazo", "videoexpander-ai", "magic-hour", "pixverse"])
      .default("all")
      .describe("Generator ID or 'all'"),
  },
  async ({ toolName }) => {
    const data = toolName === "all" ? Object.values(GENERATOR_LIMITS) : GENERATOR_LIMITS[toolName];
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

server.tool(
  "plan_promo_storyboard",
  "Build a keyframe-first, multi-ratio (16:9 + 9:16) promo video storyboard with a strict product Consistency Sheet, split-grid sizing, and HTML scroll-stop timing map (no burned-in text).",
  {
    productName: z.string().min(2),
    exactModel: z.string().min(2),
    targetRatios: z.array(z.string()).default(["16:9", "9:16"]),
    fixedProductFacts: z.array(z.string()).min(1).describe("Facts that must never drift, e.g. 'single-cylinder engine', 'GLAMOUR lettering on tank'"),
    allowTextOnVideo: z.boolean().default(false),
    strictestClipMaxSec: z.number().min(2).max(15).default(5),
    shots: z.array(
      z.object({
        name: z.string(),
        durationSec: z.number().min(1).max(30),
        cameraMove: z.string(),
        productDetail: z.string(),
        scrollStopTitle: z.string(),
        scrollStopSubtitle: z.string().optional(),
      })
    ).min(1),
  },
  async (args) => {
    const plan = buildPromoStoryboard(args);
    return {
      content: [{ type: "text", text: JSON.stringify(plan, null, 2) }],
    };
  }
);

server.tool(
  "build_ffmpeg_pipeline",
  "Generate phone-compatible ffmpeg/ffprobe commands (enforcing format=yuv420p, H.264 Main, -g 24, +faststart) for crossfade stitching, 9:16 blurred-background fill, frame extraction, or probing.",
  {
    operation: z.enum(["stitch_xfade", "blur_fill_916", "extract_frame", "probe_video"]),
    inputs: z.array(z.string()).min(1),
    output: z.string().optional(),
    xfadeDurationSec: z.number().optional(),
    clipDurationSec: z.number().optional(),
    timestampSec: z.number().optional(),
  },
  async (args) => {
    const result = buildFfmpegCommands(args);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "select_website_template",
  "Select the best free dynamic or standard static website template architecture, curated open-source template sources, and anti-mistake rules based on the user's prompt and website type.",
  {
    prompt: z.string().min(3).describe("User's website request or description"),
    websiteType: z
      .enum(["scroll-video-showcase", "saas-landing", "3d-interactive", "portfolio-agency", "ecommerce-product", "dashboard-app"])
      .optional(),
    dynamicPreference: z.enum(["free-dynamic", "standard-static", "auto"]).default("auto"),
    brandName: z.string().optional(),
    includeVideoSnippet: z.boolean().default(false),
  },
  async (args) => {
    const rec = selectWebsiteTemplate(args);
    return {
      content: [{ type: "text", text: JSON.stringify(rec, null, 2) }],
    };
  }
);

server.resource(
  "design-modes-catalog",
  "uiux://modes",
  {
    description: "Full JSON specification of all 4 Universal UI/UX design modes",
    mimeType: "application/json",
  },
  async () => ({
    contents: [
      {
        uri: "uiux://modes",
        mimeType: "application/json",
        text: JSON.stringify(DESIGN_MODES, null, 2),
      },
    ],
  })
);

server.prompt(
  "design_brief",
  "Generate an opinionated UI/UX implementation brief for Web or Android using one of the 4 modes.",
  {
    mode: ModeEnum,
    platform: z.enum(["web", "android", "both"]),
    projectDescription: z.string(),
  },
  async ({ mode, platform, projectDescription }) => {
    const spec = DESIGN_MODES[mode as DesignModeId];
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Design and build a ${platform} UI for: "${projectDescription}".
Use ${spec.name} (${spec.id}).
Philosophy: ${spec.philosophy}
Enforce these anti-patterns:
${spec.antiPatterns.map((a) => `- ${a}`).join("\n")}
Call \`get_design_system\` and \`generate_ui_scaffold\` first, then implement the full experience and verify it with \`audit_ui_code\`.`,
          },
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("universal-uiux-mcp server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error starting universal-uiux-mcp:", err);
  process.exit(1);
});
