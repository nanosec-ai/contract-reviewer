#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { handleReviewContract } from "./tools/review-contract.js";

const server = new McpServer({
  name: "contract-reviewer",
  version: "1.0.0",
}, {
  capabilities: { tools: {} },
});

server.registerTool(
  "review_contract",
  {
    title: "Review Contract",
    description: "Analyzes terms, conditions, and contracts for red flags",
    inputSchema: {
      text: z.string().describe("The contract text to review"),
      contract_type: z.string().optional().describe("Optional: type of contract (e.g. SaaS, NDA, employment)"),
    },
  },
  async (input) => {
    try {
      const result = await handleReviewContract(input);
      return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }] };
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("contract-reviewer MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
