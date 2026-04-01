import type {
  BestNextActionResponse,
  ExecutionPlan,
  ExecutionResult,
  LeverageOpportunity,
  PortfolioSnapshot,
  RecommendationCandidate,
  RiskProfile,
  YieldOpportunity,
  YieldPosition,
} from "../storage/memory-store.js";

type YieldBookView = {
  wallet: string;
  wallets?: string[];
  portfolioName?: string;
  totalValueUsd: number;
  idleFxUsd: number;
  balances: {
    fxUSD: number;
    USDC: number;
    fxSAVE: number;
  };
  positions: YieldPosition[];
  source: string;
  warnings?: string[];
  message: string;
};

type LeverageBookView = {
  wallet: string;
  wallets?: string[];
  portfolioName?: string;
  totalEquityUsd: number;
  positions: Array<{
    ownerWallet?: string;
    market: string;
    side: string;
    leverage: number;
    mintedFxUsd?: number | null;
    collateralAmount?: number | null;
    collateralToken?: string;
    ltvPercent?: number | null;
    pnlUsd?: number;
    liquidationDistancePct?: number | null;
    approximateEquityUsd?: number | null;
    debtUsd?: number | null;
  }>;
  source: string;
  warnings?: string[];
  message: string;
};

type LeverageOpportunitiesView = {
  opportunities: LeverageOpportunity[];
  topOpportunity: LeverageOpportunity | null;
  source: string;
  warnings?: string[];
  message: string;
};

type PositionAlertsView = {
  alerts: Array<{
    severity: string;
    book: string;
    title: string;
    customerImpact: string;
    suggestedAction: string;
  }>;
  status: string;
  source: string;
  warnings?: string[];
  message: string;
};

type YieldOpportunitiesView = {
  opportunities: YieldOpportunity[];
  source: string;
  warnings?: string[];
  message: string;
};

function formatUsd(value: number): string {
  if (!Number.isFinite(value)) {
    return "n/a";
  }
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}m`;
  }
  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}k`;
  }
  return `$${value.toFixed(2)}`;
}

function formatTokenAmount(value: number, decimals = 6): string {
  if (!Number.isFinite(value)) {
    return "n/a";
  }
  return value.toFixed(decimals).replace(/\.?0+$/, "");
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return "n/a";
  }
  return `${value.toFixed(2)}%`;
}

function formatRiskLevel(value?: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }

  const label = value >= 70 ? "high" : value >= 50 ? "medium" : "low";
  return `${formatPercent(value)} (${label})`;
}

function formatLeverageCollateral(
  value?: number | null,
  token?: string,
  decimals = 4,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }
  return `${formatTokenAmount(value, decimals)} ${token ?? ""}`.trim();
}

function formatLeverageMinted(value?: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }
  return `${formatTokenAmount(value, 2)} fxUSD`;
}

function formatWarnings(warnings?: string[]): string {
  if (!warnings || warnings.length === 0) {
    return "";
  }

  return `\nWarnings: ${warnings.join(" | ")}\n`;
}

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function shouldShowWalletColumn(items: Array<{ ownerWallet?: string }>): boolean {
  const owners = new Set(items.map((item) => item.ownerWallet).filter(Boolean));
  return owners.size > 1;
}

function renderEvidence(candidate: RecommendationCandidate): string {
  if (!candidate.evidence.length) {
    return "";
  }

  const rows = candidate.evidence
    .slice(0, 7)
    .map((item) => `| ${item.label} | ${item.value} |`)
    .join("\n");

  return `\n| Detail | Value |\n| --- | --- |\n${rows}\n`;
}

function evidenceValue(
  evidence: RecommendationCandidate["evidence"],
  label: string,
): string | undefined {
  return evidence.find((item) => item.label === label)?.value;
}

function renderQuickRecommendation(result: BestNextActionResponse): string {
  const recommendation = result.recommendation;

  if (!recommendation || !result.portfolio.wallets || result.portfolio.wallets.length <= 1) {
    return "";
  }

  const wallet = evidenceValue(recommendation.evidence, "Wallet");
  const riskLevel = evidenceValue(recommendation.evidence, "Risk level");
  const idleFxUsd = evidenceValue(recommendation.evidence, "Idle fxUSD");
  const why =
    riskLevel ? `Risk level is ${riskLevel}.` : idleFxUsd ? `${idleFxUsd} is ready to deploy.` : recommendation.whyNow;

  return `Quick read:\n- Wallet: ${wallet ?? "portfolio-wide"}\n- Move: ${recommendation.title}\n- Why: ${why}\n\n`;
}

function renderAccountsOverview(result: PortfolioSnapshot): string {
  if (!result.accounts || result.accounts.length <= 1) {
    return "";
  }

  const rows = result.accounts
    .map(
      (account) =>
        `| ${shortAddress(account.wallet)} | ${formatUsd(account.totalValueUsd)} | ${formatTokenAmount(account.idleFxUsd)} | ${formatUsd(account.yieldValueUsd)} | ${formatUsd(account.leverageEquityUsd)} | ${account.riskLevel} |`,
    )
    .join("\n");

  return `
**Wallets**

| Wallet | Total | Idle fxUSD | Yield | Leverage | Risk |
| --- | --- | --- | --- | --- | --- |
${rows}
`;
}

export function formatPortfolioOverview(result: PortfolioSnapshot): string {
  const showYieldWallet =
    Boolean(result.wallets && result.wallets.length > 1) ||
    shouldShowWalletColumn(result.books.yield.positions);
  const showLeverageWallet =
    Boolean(result.wallets && result.wallets.length > 1) ||
    shouldShowWalletColumn(result.books.leverage.positions);
  const yieldRows =
    result.books.yield.positions.length > 0
      ? result.books.yield.positions
          .slice(0, 5)
          .map(
            (position) =>
              `| ${showYieldWallet ? `${shortAddress(position.ownerWallet ?? "")} | ` : ""}${position.protocol} | ${position.route} | ${formatUsd(position.positionValueUsd ?? position.supplyAssetsUsd ?? 0)} |`,
          )
          .join("\n")
      : `| ${showYieldWallet ? "- | " : ""}None | No active yield positions | $0.00 |`;
  const leverageRows =
    result.books.leverage.positions.length > 0
      ? result.books.leverage.positions
          .slice(0, 5)
          .map(
            (position) =>
              `| ${showLeverageWallet ? `${shortAddress(position.ownerWallet ?? "")} | ` : ""}${position.market} ${position.side} | ${formatLeverageMinted(position.mintedFxUsd ?? position.debtUsd)} | ${formatLeverageCollateral(position.collateralAmount, position.collateralToken)} | ${formatRiskLevel(position.ltvPercent)} |`,
          )
          .join("\n")
      : `| ${showLeverageWallet ? "- | " : ""}None | n/a | n/a | n/a |`;

  return `**Portfolio Snapshot**

| Metric | Value |
| --- | --- |
| ${result.portfolioName ? "Portfolio" : "Wallet"} | ${result.wallet} |
${result.wallets && result.wallets.length > 1 ? `| Wallets | ${result.wallets.length} |\n` : ""}| Total Value | ${formatUsd(result.totalValueUsd)} |
| Idle fxUSD | ${formatTokenAmount(result.idleFxUsd)} |
| Yield Book | ${formatUsd(result.books.yield.totalValueUsd)} |
| Leverage Book | ${formatUsd(result.books.leverage.totalEquityUsd)} |
| Risk Level | ${result.riskLevel} |
| Data Source | ${result.source} |

**Yield Book**

| ${showYieldWallet ? "Wallet | " : ""}Protocol | Route | Value |
| ${showYieldWallet ? "--- | " : ""}--- | --- | --- |
${yieldRows}

**Leverage Book**

| ${showLeverageWallet ? "Wallet | " : ""}Position | You Borrowed | You Locked | Risk Level |
| ${showLeverageWallet ? "--- | " : ""}--- | --- | --- | --- |
${leverageRows}
${renderAccountsOverview(result)}
${formatWarnings(result.warnings)}
${result.message}`;
}

export function formatYieldBook(result: YieldBookView): string {
  const showWallet =
    Boolean(result.wallets && result.wallets.length > 1) || shouldShowWalletColumn(result.positions);
  const rows =
    result.positions.length > 0
      ? result.positions
          .slice(0, 6)
          .map(
            (position) =>
              `| ${showWallet ? `${shortAddress(position.ownerWallet ?? "")} | ` : ""}${position.protocol} | ${position.route} | ${formatUsd(position.positionValueUsd ?? position.supplyAssetsUsd ?? 0)} |`,
          )
          .join("\n")
      : `| ${showWallet ? "- | " : ""}None | No active positions | $0.00 |`;

  return `**Yield Book**

| Metric | Value |
| --- | --- |
| ${result.portfolioName ? "Portfolio" : "Wallet"} | ${result.wallet} |
${result.wallets && result.wallets.length > 1 ? `| Wallets | ${result.wallets.length} |\n` : ""}| Total Value | ${formatUsd(result.totalValueUsd)} |
| Idle fxUSD | ${formatTokenAmount(result.idleFxUsd)} |
| fxSAVE Balance | ${formatTokenAmount(result.balances.fxSAVE)} |
| fxUSD Balance | ${formatTokenAmount(result.balances.fxUSD)} |
| USDC Balance | ${formatTokenAmount(result.balances.USDC)} |
| Data Source | ${result.source} |

| ${showWallet ? "Wallet | " : ""}Protocol | Route | Value |
| ${showWallet ? "--- | " : ""}--- | --- | --- |
${rows}
${formatWarnings(result.warnings)}
${result.message}`;
}

export function formatLeverageBook(result: LeverageBookView): string {
  const showWallet =
    Boolean(result.wallets && result.wallets.length > 1) || shouldShowWalletColumn(result.positions);
  const rows =
    result.positions.length > 0
      ? result.positions
          .slice(0, 6)
          .map(
            (position) =>
              `| ${showWallet ? `${shortAddress(position.ownerWallet ?? "")} | ` : ""}${position.market} ${position.side} | ${formatLeverageMinted(position.mintedFxUsd ?? position.debtUsd)} | ${formatLeverageCollateral(position.collateralAmount, position.collateralToken)} | ${formatRiskLevel(position.ltvPercent)} | ${position.liquidationDistancePct === null || position.liquidationDistancePct === undefined ? "n/a" : formatPercent(position.liquidationDistancePct)} |`,
          )
          .join("\n")
      : `| ${showWallet ? "- | " : ""}None | n/a | n/a | n/a | n/a |`;

  return `**Leverage Book**

| Metric | Value |
| --- | --- |
| ${result.portfolioName ? "Portfolio" : "Wallet"} | ${result.wallet} |
${result.wallets && result.wallets.length > 1 ? `| Wallets | ${result.wallets.length} |\n` : ""}| Total Equity | ${formatUsd(result.totalEquityUsd)} |
| Data Source | ${result.source} |

| ${showWallet ? "Wallet | " : ""}Position | You Borrowed | You Locked | Risk Level | Safety Buffer |
| ${showWallet ? "--- | " : ""}--- | --- | --- | --- | --- |
${rows}
${formatWarnings(result.warnings)}
${result.message}`;
}

export function formatLeverageOpportunities(result: LeverageOpportunitiesView): string {
  const rows =
    result.opportunities.length > 0
      ? result.opportunities
          .slice(0, 5)
          .map(
            (opportunity, index) =>
              `| ${index + 1} | ${opportunity.market} ${opportunity.side} | ${opportunity.title} | ${opportunity.urgency} | ${opportunity.riskScore} |`,
          )
          .join("\n")
      : "| - | None | No leverage action needed | low | 0 |";

  const topBlock = result.topOpportunity
    ? `Top call: ${result.topOpportunity.title}\n\nWhy now: ${result.topOpportunity.whyNow}\n`
    : "Top call: No leverage change is needed right now.\n";

  return `**Leverage Opportunities**

${topBlock}
| Rank | Position | Call | Urgency | Risk Score |
| --- | --- | --- | --- | --- |
${rows}
${formatWarnings(result.warnings)}
${result.message}`;
}

export function formatYieldOpportunities(result: YieldOpportunitiesView): string {
  const rows =
    result.opportunities.length > 0
      ? result.opportunities
          .slice(0, 5)
          .map(
            (opportunity, index) =>
              `| ${index + 1} | ${opportunity.title} | ${formatPercent(opportunity.expectedReturn)} | ${opportunity.liquidityProfile} | ${opportunity.riskLevel} |`,
          )
          .join("\n")
      : "| - | No routes available | n/a | n/a | n/a |";

  return `**Yield Opportunities**

| Rank | Route | APY | Liquidity | Risk |
| --- | --- | --- | --- | --- |
${rows}
${formatWarnings(result.warnings)}
${result.message}`;
}

export function formatBestNextAction(result: BestNextActionResponse): string {
  const recommendation = result.recommendation;

  if (!recommendation) {
    return `**Best Next Action**

No recommendation is available right now.
${formatWarnings(result.warnings)}
${result.message}`;
  }

  return `**Best Next Action**

${renderQuickRecommendation(result)}${recommendation.title}

| Metric | Value |
| --- | --- |
| Action | ${recommendation.action} |
| Confidence | ${recommendation.confidence.toFixed(2)} |
| Why | ${recommendation.reason} |
| Why Now | ${recommendation.whyNow} |
| Upside | ${recommendation.expectedUpside} |
| Main Risk | ${recommendation.mainRisk} |
| Data Source | ${result.source} |
${renderEvidence(recommendation)}
${formatWarnings(result.warnings)}
${result.message}`;
}

export function formatExecutionPlan(result: ExecutionPlan): string {
  const approvals =
    result.approvals.length > 0 ? result.approvals.join(" | ") : "None";
  const transactions =
    result.transactions.length > 0 ? result.transactions.join(" | ") : "None";
  const executionRoute =
    result.executionPath === "bankr-fxsave" ? "bankr-fxsave" : "preview-only";
  const executionSteps =
    result.executionSteps && result.executionSteps.length > 0
      ? result.executionSteps.map((step) => `${step.kind}: ${step.description}`).join(" | ")
      : "None";

  return `**Execution Preview**

${result.title}

| Metric | Value |
| --- | --- |
| Action | ${result.action} |
| Status | ${result.status} |
| Readiness | ${result.executionReadiness} |
| Execution Route | ${executionRoute} |
| Based On | ${result.basedOnRecommendationId ?? "manual"} |
| Approvals | ${approvals} |
| Transactions | ${transactions} |
| Live Steps | ${executionSteps} |
| Preview Summary | ${result.previewSummary} |

${result.message}`;
}

export function formatExecutionResult(result: ExecutionResult): string {
  const submittedRows =
    result.submittedSteps && result.submittedSteps.length > 0
      ? result.submittedSteps
          .map(
            (step) =>
              `| ${step.kind} | ${step.status} | ${step.chainId} | ${step.transactionHash} |`,
          )
          .join("\n")
      : "| None | n/a | n/a | n/a |";

  return `**Execution Result**

| Metric | Value |
| --- | --- |
| Plan | ${result.planId} |
| Status | ${result.status} |
| Executed | ${result.executed ? "yes" : "no"} |
| Readiness | ${result.executionReadiness ?? "n/a"} |

| Step | Status | Chain | Transaction |
| --- | --- | --- | --- |
${submittedRows}

${result.nextStep ? `${result.nextStep}\n\n` : ""}${result.message}`;
}

export function formatRiskProfile(result: RiskProfile): string {
  return `**Risk Profile**

| Metric | Value |
| --- | --- |
| Wallet | ${result.wallet} |
| Profile | ${result.profileLabel} |
| Yield Preference | ${result.yieldPreference} |
| Leverage Preference | ${result.leveragePreference} |
| Liquidity Preference | ${result.liquidityPreference} |
| Data Source | ${result.source ?? "n/a"} |

${result.message ?? ""}`;
}

export function formatPositionAlerts(result: PositionAlertsView): string {
  const rows =
    result.alerts.length > 0
      ? result.alerts
          .map(
            (alert) =>
              `| ${alert.severity} | ${alert.book} | ${alert.title} | ${alert.suggestedAction} |`,
          )
          .join("\n")
      : "| ok | portfolio | No active alerts | Keep monitoring |";

  return `**Risk Alerts**

| Metric | Value |
| --- | --- |
| Status | ${result.status} |
| Data Source | ${result.source} |

| Severity | Book | Alert | Suggested Action |
| --- | --- | --- | --- |
${rows}
${formatWarnings(result.warnings)}
${result.message}`;
}
