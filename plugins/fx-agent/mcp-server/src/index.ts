import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerExecutionTools } from "./tools/execution-tools.js";
import { registerLeverageTools } from "./tools/leverage-tools.js";
import { registerPortfolioTools } from "./tools/portfolio-tools.js";
import { registerRecommendationTools } from "./tools/recommendation-tools.js";
import { registerRiskTools } from "./tools/risk-tools.js";
import { registerYieldTools } from "./tools/yield-tools.js";

const server = new McpServer({
  name: "fx-agent",
  version: "0.1.0",
});

registerPortfolioTools(server);
registerRecommendationTools(server);
registerYieldTools(server);
registerLeverageTools(server);
registerExecutionTools(server);
registerRiskTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
