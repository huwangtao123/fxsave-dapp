export type RiskLevel = "low" | "medium" | "high";
export type LiquidityProfile = "high" | "medium" | "low";
export type DataSource = "seed" | "live" | "mixed" | "reference";
export type RecommendationEvidence = {
  label: string;
  value: string;
  note?: string;
};
export type RecommendationAction =
  | "deploy_idle_fxusd"
  | "rotate_yield_exposure"
  | "reduce_leverage_risk"
  | "hold_current_allocation";
export type ExecutionReadiness = "preview_only" | "ready";
export type ExecutionStep = {
  id: string;
  kind: "approval" | "bundle";
  description: string;
  transaction: {
    to: string;
    chainId: number;
    value?: string;
    data?: string;
    gas?: string;
  };
};

export type ExecutionResult = {
  planId: string;
  status: "confirmation_required" | "preview_only" | "executed" | "partial_failure";
  executionReadiness?: ExecutionReadiness;
  executed: boolean;
  message: string;
  nextStep?: string;
  submittedSteps?: Array<{
    id: string;
    kind: "approval" | "bundle";
    transactionHash: string;
    status: string;
    chainId: number;
  }>;
};

export type PortfolioOverview = {
  wallet: string;
  wallets?: string[];
  portfolioName?: string;
  totalValueUsd: number;
  yieldValueUsd: number;
  leverageEquityUsd: number;
  idleFxUsd: number;
  riskLevel: RiskLevel;
  recommendedAction?: string;
  source: DataSource;
};

export type PortfolioAccountSummary = {
  wallet: string;
  totalValueUsd: number;
  yieldValueUsd: number;
  leverageEquityUsd: number;
  idleFxUsd: number;
  riskLevel: RiskLevel;
  source: DataSource;
};

export type YieldPosition = {
  id: string;
  ownerWallet?: string;
  protocol: string;
  route: string;
  positionValueUsd?: number;
  shares?: string;
  depositTokenSymbol?: string;
  currentLpShares?: string;
  currentTotalSupply?: string;
  apr?: number;
  riskLevel?: RiskLevel | number;
  farmingType?: string;
  marketKey?: string;
  supplyAssetsUsd?: number;
  borrowAssetsUsd?: number;
  collateralUsd?: number;
  healthFactor?: number | null;
  currentLtvPercent?: number;
  recommendedAction?: string;
  source?: DataSource;
  raw?: unknown;
};

export type PortfolioSnapshot = PortfolioOverview & {
  accounts: PortfolioAccountSummary[];
  books: {
    yield: {
      totalValueUsd: number;
      positions: YieldPosition[];
    };
    leverage: {
      totalEquityUsd: number;
      positions: LeveragePosition[];
    };
  };
  balances: {
    fxUSD: number;
    USDC: number;
    fxSAVE: number;
  };
  warnings?: string[];
  message: string;
};

export type YieldOpportunity = {
  id: string;
  title: string;
  expectedReturn: number;
  liquidityProfile: LiquidityProfile;
  riskLevel: RiskLevel;
  routeType: string;
  protocolTags: string[];
  executionReadiness: ExecutionReadiness;
  planner?: "fxsave" | "hydrex" | "morpho" | "manual";
  plannerArgs?: Record<string, string>;
  source?: DataSource;
  routeLabel?: string;
  riskSummary?: string;
  evidence?: RecommendationEvidence[];
};

export type LeveragePosition = {
  id: string;
  ownerWallet?: string;
  market: "ETH" | "BTC";
  side: "long" | "short";
  leverage: number;
  mintedFxUsd?: number | null;
  collateralAmount?: number | null;
  collateralToken?: string;
  ltvPercent?: number | null;
  pnlUsd?: number;
  liquidationDistancePct?: number | null;
  approximateEquityUsd?: number | null;
  debtUsd?: number | null;
  source?: DataSource;
};

export type LeverageOpportunity = {
  id: string;
  title: string;
  market: "ETH" | "BTC";
  side: "long" | "short";
  suggestedAction: "reduce_now" | "trim_or_watch" | "hold";
  urgency: RiskLevel;
  riskScore: number;
  whyNow: string;
  expectedImpact: string;
  mainRisk: string;
  confidence: number;
  evidence: RecommendationEvidence[];
  source?: DataSource;
};

export type RiskProfile = {
  wallet: string;
  profileLabel: "conservative" | "balanced" | "aggressive";
  yieldPreference: "stable" | "balanced" | "max";
  leveragePreference: "conservative" | "moderate" | "aggressive";
  liquidityPreference: LiquidityProfile;
  source?: DataSource;
  message?: string;
};

export type RecommendationCandidate = {
  id: string;
  action: RecommendationAction;
  book: "yield" | "leverage" | "portfolio";
  title: string;
  reason: string;
  whyNow: string;
  expectedUpside: string;
  mainRisk: string;
  confidence: number;
  score: number;
  previewPath: string[];
  protocolTags: string[];
  executionReadiness: ExecutionReadiness;
  planner?: "fxsave" | "hydrex" | "morpho" | "manual";
  plannerArgs?: Record<string, string>;
  source?: DataSource;
  evidence: RecommendationEvidence[];
  whyNotNextBest?: string;
};

export type BestNextActionResponse = {
  portfolio: PortfolioSnapshot;
  profile: RiskProfile;
  recommendation: RecommendationCandidate | null;
  alternative: RecommendationCandidate | null;
  candidates: RecommendationCandidate[];
  source: DataSource;
  message: string;
  warnings?: string[];
};

export type ExecutionPlan = {
  id: string;
  instruction: string;
  action: RecommendationAction;
  title: string;
  planOnly: boolean;
  basedOnRecommendationId?: string;
  approvals: string[];
  transactions: string[];
  preflightChecks: string[];
  previewPath: string[];
  previewSummary: string;
  executionReadiness: ExecutionReadiness;
  executionPath?: "bankr-fxsave";
  executionSteps?: ExecutionStep[];
  status: "preview_ready" | "confirmation_required" | "preview_only";
  message: string;
  previewPayload?: unknown;
};

const portfolioSeed: PortfolioOverview = {
  wallet: "0x0000000000000000000000000000000000000000",
  totalValueUsd: 11850,
  yieldValueUsd: 7200,
  leverageEquityUsd: 2850,
  idleFxUsd: 1800,
  riskLevel: "medium",
  source: "seed",
};

const yieldOpportunitySeed: YieldOpportunity[] = [
  {
    id: "yield-fxsave-core",
    title: "Deploy idle fxUSD into fxSAVE core route",
    expectedReturn: 8.2,
    liquidityProfile: "high",
    riskLevel: "low",
    routeType: "fxsave",
    protocolTags: ["fxSAVE", "Base"],
    executionReadiness: "preview_only",
  },
  {
    id: "yield-morpho-lending",
    title: "Rotate a slice of idle fxUSD into the Morpho lending route",
    expectedReturn: 9.1,
    liquidityProfile: "high",
    riskLevel: "medium",
    routeType: "lending",
    protocolTags: ["Morpho", "Base"],
    executionReadiness: "preview_only",
  },
  {
    id: "yield-hydrex-vault",
    title: "Use the Hydrex single-sided vault for higher carry",
    expectedReturn: 10.4,
    liquidityProfile: "medium",
    riskLevel: "medium",
    routeType: "vault",
    protocolTags: ["Hydrex", "Base"],
    executionReadiness: "preview_only",
  },
];

const leveragePositionSeed: LeveragePosition[] = [
  {
    id: "btc-long-mainnet",
    market: "BTC",
    side: "long",
    leverage: 2.1,
    mintedFxUsd: 6000,
    collateralAmount: 0.1184,
    collateralToken: "WBTC",
    ltvPercent: 75.03,
    pnlUsd: 240,
    liquidationDistancePct: 34,
  },
];

const leverageOpportunitySeed: LeverageOpportunity[] = [
  {
    id: "lev-reduce-btc",
    title: "Trim BTC leverage by one step",
    market: "BTC",
    side: "long",
    suggestedAction: "trim_or_watch",
    urgency: "medium",
    riskScore: 61,
    whyNow: "The BTC book is above 2x leverage, so trimming a little would widen the decision window.",
    expectedImpact: "Widen liquidation distance from 34% to an estimated 46%",
    mainRisk: "You give up part of the upside if BTC squeezes higher",
    confidence: 0.56,
    evidence: [
      { label: "Minted fxUSD", value: "6000 fxUSD" },
      { label: "Collateral", value: "0.1184 WBTC" },
      { label: "LTV", value: "75.03%" },
      { label: "Current leverage", value: "2.10x" },
      { label: "Liquidation distance", value: "34.00%" },
      { label: "Risk score", value: "61" },
    ],
    source: "seed",
  },
];

const riskProfileSeed: RiskProfile = {
  wallet: portfolioSeed.wallet,
  profileLabel: "balanced",
  yieldPreference: "balanced",
  leveragePreference: "moderate",
  liquidityPreference: "high",
};

const planStore = new Map<string, ExecutionPlan>();

export function getSeedPortfolio(): PortfolioOverview {
  return portfolioSeed;
}

export function getSeedYieldOpportunities(): YieldOpportunity[] {
  return yieldOpportunitySeed;
}

export function getSeedLeveragePositions(): LeveragePosition[] {
  return leveragePositionSeed;
}

export function getSeedLeverageOpportunities(): LeverageOpportunity[] {
  return leverageOpportunitySeed;
}

export function getSeedRiskProfile(wallet?: string): RiskProfile {
  return {
    ...riskProfileSeed,
    wallet: wallet ?? riskProfileSeed.wallet,
  };
}

export function saveExecutionPlan(plan: ExecutionPlan): ExecutionPlan {
  planStore.set(plan.id, plan);
  return plan;
}

export function getExecutionPlan(planId: string): ExecutionPlan | undefined {
  return planStore.get(planId);
}
