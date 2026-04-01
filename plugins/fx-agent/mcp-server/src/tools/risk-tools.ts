import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatPositionAlerts, formatRiskProfile } from "../presentation/formatters.js";
import { getPositionAlerts, getRiskProfile } from "../services/risk-service.js";

export function registerRiskTools(server: McpServer) {
  server.registerTool(
    "get_risk_profile",
    {
      description: "Return the stored risk preferences for a wallet or saved portfolio.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
      },
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string }) => {
      const result = await getRiskProfile(args);
      return {
        content: [
          {
            type: "text",
            text: formatRiskProfile(result),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_position_alerts",
    {
      description: "Return current risk alerts across Yield Book and Leverage Book for a wallet or saved portfolio.",
      inputSchema: {
        wallet: z.string().optional().describe("Single wallet address"),
        wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
        portfolio: z.string().optional().describe("Saved portfolio name"),
      },
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string }) => {
      const result = await getPositionAlerts(args);
      return {
        content: [
          {
            type: "text",
            text: formatPositionAlerts(result),
          },
        ],
      };
    },
  );
}
