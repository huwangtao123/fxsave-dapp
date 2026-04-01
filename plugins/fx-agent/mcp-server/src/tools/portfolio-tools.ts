import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  formatLeverageBook,
  formatPortfolioOverview,
  formatYieldBook,
} from "../presentation/formatters.js";
import {
  deletePortfolio,
  listSavedPortfolios,
  savePortfolio,
} from "../storage/portfolio-registry.js";
import {
  getLeverageBook,
  getPortfolioOverview,
  getYieldBook,
} from "../services/portfolio-service.js";

export function registerPortfolioTools(server: McpServer) {
  const targetSchema = {
    wallet: z.string().optional().describe("Single wallet address"),
    wallets: z.array(z.string()).optional().describe("Multiple wallet addresses"),
    portfolio: z.string().optional().describe("Saved portfolio name"),
  };

  server.registerTool(
    "get_portfolio_overview",
    {
      description: "Aggregate exposure for a wallet, multiple wallets, or a saved portfolio.",
      inputSchema: targetSchema,
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string }) => {
      const result = await getPortfolioOverview(args);
      return {
        content: [
          {
            type: "text",
            text: formatPortfolioOverview(result),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_yield_book",
    {
      description: "Return the current Yield Book view for a wallet or saved portfolio.",
      inputSchema: targetSchema,
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string }) => {
      const result = await getYieldBook(args);
      return {
        content: [
          {
            type: "text",
            text: formatYieldBook(result),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_leverage_book",
    {
      description: "Return the current Leverage Book view for a wallet or saved portfolio.",
      inputSchema: targetSchema,
    },
    async (args: { wallet?: string; wallets?: string[]; portfolio?: string }) => {
      const result = await getLeverageBook(args);
      return {
        content: [
          {
            type: "text",
            text: formatLeverageBook(result),
          },
        ],
      };
    },
  );

  server.registerTool(
    "save_portfolio",
    {
      description: "Save a named portfolio made from multiple wallet addresses.",
      inputSchema: {
        name: z.string().describe("Portfolio name"),
        wallets: z.array(z.string()).min(1).describe("Wallet addresses to save"),
        note: z.string().optional().describe("Optional note for this portfolio"),
      },
    },
    async (args: { name: string; wallets: string[]; note?: string }) => {
      const saved = await savePortfolio(args);
      return {
        content: [
          {
            type: "text",
            text: `Saved portfolio **${saved.name}** with ${saved.wallets.length} wallet${saved.wallets.length === 1 ? "" : "s"}.\n\n${saved.wallets.map((wallet) => `- ${wallet}`).join("\n")}${saved.note ? `\n\nNote: ${saved.note}` : ""}`,
          },
        ],
      };
    },
  );

  server.registerTool(
    "list_portfolios",
    {
      description: "List saved portfolios that group multiple wallet addresses.",
      inputSchema: {},
    },
    async () => {
      const portfolios = await listSavedPortfolios();
      const body =
        portfolios.length > 0
          ? portfolios
              .map(
                (portfolio) =>
                  `- ${portfolio.name}: ${portfolio.wallets.length} wallet${portfolio.wallets.length === 1 ? "" : "s"}${portfolio.note ? ` — ${portfolio.note}` : ""}`,
              )
              .join("\n")
          : "No saved portfolios yet.";

      return {
        content: [
          {
            type: "text",
            text: `**Saved Portfolios**\n\n${body}`,
          },
        ],
      };
    },
  );

  server.registerTool(
    "delete_portfolio",
    {
      description: "Delete a saved portfolio by name.",
      inputSchema: {
        name: z.string().describe("Portfolio name"),
      },
    },
    async (args: { name: string }) => {
      const deleted = await deletePortfolio(args.name);
      return {
        content: [
          {
            type: "text",
            text: deleted
              ? `Deleted portfolio **${args.name}**.`
              : `Portfolio **${args.name}** was not found.`,
          },
        ],
      };
    },
  );
}
