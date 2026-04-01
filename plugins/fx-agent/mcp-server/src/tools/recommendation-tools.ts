import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatBestNextAction } from "../presentation/formatters.js";
import { getBestNextAction } from "../services/recommendation-service.js";

export function registerRecommendationTools(server: McpServer) {
  server.registerTool(
    "get_best_next_action",
    {
      description:
        "Recommend the single best next action for a wallet or saved portfolio, including rationale, confidence, and why this move fits best right now.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
        profile: z.string().optional().describe("Risk-reward profile label override"),
      },
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string; profile?: string }) => {
      const result = await getBestNextAction(args);
      return {
        content: [
          {
            type: "text",
            text: formatBestNextAction(result),
          },
        ],
      };
    },
  );
}
