import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DESIGN_MODES, DesignModeId } from "./modes.js";
import { KnowledgeStore } from "./knowledge/store.js";
import { PatternLibrary } from "./patterns/library.js";
import { UserPreferenceStore } from "./preferences/store.js";
import { WorkflowEngine } from "./commands/workflowEngine.js";
import { OAuth21Provider } from "./security/oauth21.js";
import {
  TOOL_REGISTRY,
  executeRegisteredTool,
  ExecutionContext,
} from "./registry/toolRegistry.js";

export interface McpRequestContext {
  callerProjectId?: string | null;
  actor?: string;
  authType?: "stdio" | "api-key" | "oauth2.1";
  scopes?: string[];
}

let sharedStore: KnowledgeStore | null = null;
let sharedPatterns: PatternLibrary | null = null;
let sharedPrefs: UserPreferenceStore | null = null;
let sharedWorkflow: WorkflowEngine | null = null;
let sharedOAuth: OAuth21Provider | null = null;

export function getSharedKnowledgeStore(): KnowledgeStore {
  if (!sharedStore) {
    sharedStore = new KnowledgeStore();
  }
  return sharedStore;
}

export function getSharedPatternLibrary(): PatternLibrary {
  if (!sharedPatterns) {
    sharedPatterns = new PatternLibrary(getSharedKnowledgeStore());
  }
  return sharedPatterns;
}

export function getSharedPreferenceStore(): UserPreferenceStore {
  if (!sharedPrefs) {
    sharedPrefs = new UserPreferenceStore(getSharedKnowledgeStore());
  }
  return sharedPrefs;
}

export function getSharedWorkflowEngine(): WorkflowEngine {
  if (!sharedWorkflow) {
    sharedWorkflow = new WorkflowEngine(
      getSharedKnowledgeStore(),
      getSharedPatternLibrary(),
      getSharedPreferenceStore()
    );
  }
  return sharedWorkflow;
}

export function getSharedOAuthProvider(): OAuth21Provider {
  if (!sharedOAuth) {
    sharedOAuth = new OAuth21Provider(getSharedKnowledgeStore());
  }
  return sharedOAuth;
}

export const ModeEnum = z.enum([
  "anti-ai-slop",
  "cinematic-scroll",
  "spatial-bento",
  "interactive-3d",
]);

export function createMcpServer(context?: McpRequestContext): McpServer {
  const execCtx: ExecutionContext = {
    transport: "mcp",
    authType: context?.authType ?? "stdio",
    actor: context?.actor ?? "mcp-client",
    callerProjectId: context?.callerProjectId ?? null,
    scopes: context?.scopes ?? ["mcp:read", "mcp:write", "mcp:admin"],
  };

  const server = new McpServer({
    name: "universal-uiux-mcp",
    version: "2.4.0",
  });

  for (const def of TOOL_REGISTRY) {
    server.tool(
      def.name,
      def.description,
      def.zodShape,
      {
        readOnlyHint: def.requiredScope === "mcp:read",
        destructiveHint: Boolean(def.adminOnly),
        idempotentHint: def.requiredScope === "mcp:read",
        openWorldHint: false,
      },
      async (args: Record<string, unknown>) => {
        const result = await executeRegisteredTool(def, args, execCtx);
        return {
          content: [
            {
              type: "text" as const,
              text: typeof result === "string" ? result : JSON.stringify(result, null, 2),
            },
          ],
        };
      }
    );
  }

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
Call \`select_website_template\`, \`get_design_system\`, and \`generate_ui_scaffold\` first, then implement the full experience and verify it with \`audit_ui_code\`.`,
            },
          },
        ],
      };
    }
  );

  server.prompt(
    "creative_director_workflow",
    "Hand all creative direction, world-building, and visual reasoning to the connected AI agent (ChatGPT/Claude/Antigravity) while the MCP provides memory, recipes, constraints, verification, and persistence.",
    {
      brief: z.string(),
      brandName: z.string().optional(),
    },
    async ({ brief, brandName }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `You are the PRIMARY Creative Director and Reasoning Layer for "${brandName || "this project"}".
Brief: "${brief}"

Use Universal UI/UX Intelligence MCP as your persistent memory, recipe library, technical constraint engine, and verifier:
1. Call \`detect_knowledge_gaps\` and \`retrieve_design_knowledge\` (with domain & technique terms) to load relevant principles, \`matchedRecipes\`, and any negative-memory reminders.
2. Call \`direct_cinematic_experience\` to get technical constraints and negation-aware rendering advice (treat its deterministic output strictly as a baseline fallback).
3. Use YOUR creative reasoning to invent an original world bible, variable-length scene-by-scene storyboard, typography, lighting, and asset plan (avoid generic dark-mode or bento defaults unless truly justified).
4. Optional: call \`create_host_reasoning_task\` -> \`submit_host_reasoning_result\` (and \`get_host_reasoning_task\`) to persist your reasoning for review.
5. Build the experience using validated recipes (\`retrieve_motion_recipes\`), then verify it with \`run_playwright_experiment\` and \`evaluate_ui_layered\`.
6. Record verified lessons and failures with \`record_project_reflection\`.`,
          },
        },
      ],
    })
  );

  return server;
}
