import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatYieldOpportunities } from "../presentation/formatters.js";
import { compareYieldRoutes, getYieldOpportunities } from "../services/yield-service.js";

export function registerYieldTools(server: McpServer) {
  server.registerTool(
    "get_yield_opportunities",
    {
      description: "Find the best fxUSD-related yield opportunities for a wallet or saved portfolio.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
        profile: z.string().optional().describe("Risk-reward profile label"),
      },
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string; profile?: string }) => {
      const result = await getYieldOpportunities(args);
      return {
        content: [
          {
            type: "text",
            text: formatYieldOpportunities(result),
          },
        ],
      };
    },
  );

  server.registerTool(
    "compare_yield_routes",
    {
      description: "Compare candidate yield routes in customer-facing terms.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
        amountUsd: z.number().optional().describe("Target allocation size"),
      },
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string; amountUsd?: number }) => {
      const result = await compareYieldRoutes(args);
      return {
        content: [
          {
            type: "text",
            text: formatYieldOpportunities({
              opportunities: result.routes,
              source: result.source,
              warnings: result.warnings,
              message: result.message,
            }),
          },
        ],
      };
    },
  );
}
