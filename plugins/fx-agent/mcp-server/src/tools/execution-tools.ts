import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatExecutionPlan, formatExecutionResult } from "../presentation/formatters.js";
import { buildExecutionPlan, executePlan } from "../services/execution-service.js";

export function registerExecutionTools(server: McpServer) {
  server.registerTool(
    "build_execution_plan",
    {
      description:
        "Turn a user instruction or recommendation into a preview-first execution plan.",
      inputSchema: {
        instruction: z.string().describe("Customer instruction"),
        wallet: z.string().optional().describe("Wallet address"),
        profile: z.string().optional().describe("Risk profile override"),
        recommendationId: z
          .string()
          .optional()
          .describe("Recommendation identifier from get_best_next_action"),
        planOnly: z.boolean().optional().describe("Preview only"),
      },
    },
    async (args: {
      instruction: string;
      wallet?: string;
      profile?: string;
      recommendationId?: string;
      planOnly?: boolean;
    }) => {
      const result = await buildExecutionPlan(args);
      return {
        content: [
          {
            type: "text",
            text: formatExecutionPlan(result),
          },
        ],
      };
    },
  );

  server.registerTool(
    "execute_plan",
    {
      description:
        "Confirm execution of a previously built plan. Live execution currently exists only for the fxSAVE deploy path through Bankr.",
      inputSchema: {
        planId: z.string().optional().describe("Plan identifier"),
        confirm: z
          .boolean()
          .optional()
          .describe("Explicit confirmation after preview review"),
      },
    },
    async (args: { planId?: string; confirm?: boolean }) => {
      const result = await executePlan(args);
      return {
        content: [
          {
            type: "text",
            text: formatExecutionResult(result),
          },
        ],
      };
    },
  );
}
