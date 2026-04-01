const args = process.argv.slice(2);

function readFlag(name) {
  const index = args.indexOf(name);
  if (index === -1) {
    return null;
  }

  return args[index + 1] ?? null;
}

const wallet = readFlag("--wallet") ?? process.env.FX_AGENT_TEST_WALLET ?? null;
const walletsFlag = readFlag("--wallets");
const portfolio = readFlag("--portfolio") ?? null;
const profile = readFlag("--profile") ?? undefined;
const instruction = readFlag("--instruction") ?? "Execute the recommended action";
const wallets = walletsFlag
  ? walletsFlag
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  : [];

if (!wallet && wallets.length === 0 && !portfolio) {
  console.error(
    "Usage: npm run demo -- --wallet 0x... [--profile balanced] OR --wallets 0x...,0x... OR --portfolio name",
  );
  process.exit(1);
}

const {
  formatBestNextAction,
  formatExecutionPlan,
  formatLeverageOpportunities,
  formatPortfolioOverview,
  formatPositionAlerts,
  formatRiskProfile,
  formatYieldOpportunities,
} = await import("../dist/presentation/formatters.js");
const { buildExecutionPlan } = await import("../dist/services/execution-service.js");
const { getLeverageOpportunities } = await import("../dist/services/leverage-service.js");
const { getPortfolioOverview } = await import("../dist/services/portfolio-service.js");
const { getBestNextAction } = await import("../dist/services/recommendation-service.js");
const { getPositionAlerts, getRiskProfile } = await import("../dist/services/risk-service.js");
const { getYieldOpportunities } = await import("../dist/services/yield-service.js");

const target =
  portfolio !== null
    ? { portfolio }
    : wallets.length > 0
      ? { wallets, wallet: wallet ?? undefined }
      : { wallet };

const singleWallet =
  portfolio === null && wallets.length === 0
    ? wallet
    : portfolio === null && wallets.length === 1 && !wallet
      ? wallets[0]
      : null;

const [portfolioView, bestNextAction, yieldRoutes, leverageRoutes, alerts, riskProfile] =
  await Promise.all([
    getPortfolioOverview(target),
    getBestNextAction({ ...target, profile }),
    getYieldOpportunities(target),
    getLeverageOpportunities(target, profile),
    getPositionAlerts(target),
    getRiskProfile(target, profile),
  ]);

const executionPlan = singleWallet
  ? await buildExecutionPlan({ instruction, wallet: singleWallet, profile })
  : {
      id: "portfolio-preview-disabled",
      instruction,
      action: "hold_current_allocation",
      title: "Execution preview requires a single wallet",
      planOnly: true,
      approvals: [],
      transactions: [],
      preflightChecks: ["Choose one wallet before building an execution plan."],
      previewPath: ["Pick a wallet", "Preview the action", "Confirm if needed"],
      previewSummary: "Execution preview is disabled for multi-wallet portfolio views.",
      executionReadiness: "preview_only",
      status: "preview_only",
      message:
        "This view is aggregated across multiple wallets or a saved portfolio. Pick one wallet before building an execution plan.",
    };

const sections = [
  formatPortfolioOverview(portfolioView),
  formatBestNextAction(bestNextAction),
  formatYieldOpportunities(yieldRoutes),
  formatLeverageOpportunities(leverageRoutes),
  formatExecutionPlan(executionPlan),
  formatRiskProfile(riskProfile),
  formatPositionAlerts(alerts),
];

console.log(sections.join("\n\n"));
