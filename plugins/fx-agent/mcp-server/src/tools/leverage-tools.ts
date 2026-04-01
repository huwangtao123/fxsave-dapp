import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatLeverageBook, formatLeverageOpportunities } from "../presentation/formatters.js";
import { getLeverageOpportunities } from "../services/leverage-service.js";
import { getLeverageBook } from "../services/portfolio-service.js";

export function registerLeverageTools(server: McpServer) {
  server.registerTool(
    "get_leverage_positions",
    {
      description: "Get current ETH and BTC leverage positions for a wallet or saved portfolio.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
      },
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string }) => ({
      content: [
        {
          type: "text",
          text: formatLeverageBook(await getLeverageBook(args)),
        },
      ],
    }),
  );

  server.registerTool(
    "get_leverage_opportunities",
    {
      description: "Suggest the next leverage adjustment for the current book.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
        profile: z
          .enum(["conservative", "balanced", "aggressive"])
          .optional()
          .describe("Risk profile override"),
      },
    },
    async (args: {
      wallet?: string;
      wallets?: string[];
      portfolio?: string;
      profile?: "conservative" | "balanced" | "aggressive";
    }) => ({
      content: [
        {
          type: "text",
          text: formatLeverageOpportunities(
            await getLeverageOpportunities(args, args.profile),
          ),
        },
      ],
    }),
  );
}
