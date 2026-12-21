#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createMcpServer } from "./serverFactory.js";

async function main() {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("universal-uiux-mcp server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error starting universal-uiux-mcp:", err);
  process.exit(1);
});
