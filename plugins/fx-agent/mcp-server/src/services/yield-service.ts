import { getFxSaveSharePrice } from "../adapters/fxsdk-adapter.js";
import { getMorphoAgenticVault, getMorphoRecommendations } from "../adapters/morpho-adapter.js";
import {
  type RecommendationEvidence,
  getSeedYieldOpportunities,
  type RiskLevel,
  type YieldOpportunity,
} from "../storage/memory-store.js";
import {
  resolvePortfolioTarget,
  type PortfolioTargetInput,
} from "./portfolio-target-service.js";

function morphoVaultLiquidityProfile(liquidityUsd: number) {
  if (liquidityUsd >= 100_000) {
    return "high" as const;
  }
  if (liquidityUsd >= 1_000) {
    return "medium" as const;
  }
  return "low" as const;
}

function formatCompactUsd(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}m`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}k`;
  }
  return `$${value.toFixed(2)}`;
}

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function referenceFxSaveRoute(): YieldOpportunity {
  const evidence: RecommendationEvidence[] = [
    { label: "Route type", value: "Cross-chain fxSAVE mint" },
    { label: "Expected APY", value: "6.20%" },
    { label: "Liquidity", value: "High" },
    { label: "Risk", value: "Low", note: "Core fxUSD savings route" },
  ];

  return {
    id: "yield-fxsave-reference",
    title: "Deploy idle fxUSD into fxSAVE core route",
    expectedReturn: 6.2,
    liquidityProfile: "high" as const,
    riskLevel: "low" as const,
    routeType: "fxsave",
    protocolTags: ["fxSAVE", "Base"],
    executionReadiness: "preview_only" as const,
    planner: "fxsave" as const,
    source: "reference" as const,
    routeLabel: "Cross-chain savings route",
    riskSummary: "Low-risk core route with bridge friction on entry and exit.",
    evidence,
  };
}

export async function getYieldOpportunities(input?: PortfolioTargetInput) {
  const target = await resolvePortfolioTarget(input);

  if (target.wallets.length === 0) {
    return {
      opportunities: getSeedYieldOpportunities(),
      topRoute: getSeedYieldOpportunities()[0] ?? null,
      source: "seed" as const,
      message: "Yield routing is running in demo mode because no live wallet was provided.",
    };
  }

  const [morphoVault, morpho, fxSaveMetrics] = await Promise.allSettled([
    getMorphoAgenticVault(),
    getMorphoRecommendations(3),
    getFxSaveSharePrice(),
  ]);
  const warnings: string[] = [];
  const opportunities: YieldOpportunity[] = [referenceFxSaveRoute()];

  if (morphoVault.status === "fulfilled") {
    const vault = morphoVault.value.vault;
    const netApyPercent = Number((vault.netApy * 100).toFixed(2));
    opportunities.push({
      id: `yield-morpho-vault-${vault.address.toLowerCase()}`,
      title: `Deploy idle fxUSD into Morpho ${vault.name} vault`,
      expectedReturn: netApyPercent,
      liquidityProfile: morphoVaultLiquidityProfile(vault.liquidityUsd),
      riskLevel: "medium" as RiskLevel,
      routeType: "vault",
      protocolTags: ["Morpho", "Base", "fxUSD"],
      executionReadiness: "preview_only" as const,
      planner: "manual" as const,
      plannerArgs: {
        vaultAddress: vault.address,
      },
      source: "live" as const,
      routeLabel: `Managed Morpho vault (${vault.name})`,
      riskSummary:
        "Managed vault curated for agentic-token collateral markets. Current carry is mostly reward-driven and instant liquidity is thin.",
      evidence: [
        { label: "Route type", value: "Morpho vault" },
        { label: "Net APY", value: `${netApyPercent.toFixed(2)}%` },
        {
          label: "Vault native APY",
          value: `${(vault.netApyExcludingRewards * 100).toFixed(2)}%`,
        },
        {
          label: "Rewards APR",
          value: `${(vault.rewardsApy * 100).toFixed(2)}%`,
        },
        { label: "Vault TVL", value: formatCompactUsd(vault.totalAssetsUsd) },
        { label: "Available liquidity", value: formatCompactUsd(vault.liquidityUsd) },
        {
          label: "Curator",
          value: shortAddress(vault.curatorAddress),
        },
      ],
    });
  } else {
    warnings.push("Morpho vault data was unavailable.");
  }

  if (morpho.status === "fulfilled") {
    const topMarket = morpho.value.markets[0];
    if (topMarket) {
      opportunities.push({
        id: `yield-morpho-${topMarket.uniqueKey.toLowerCase()}`,
        title: `Supply fxUSD into Morpho ${topMarket.title}`,
        expectedReturn: Number((Number(topMarket.state.supplyApy ?? 0) * 100).toFixed(2)),
        liquidityProfile:
          Number(topMarket.state.liquidityAssetsUsd ?? 0) >= 100_000
            ? "high"
            : "medium",
        riskLevel:
          topMarket.collateralRiskClass === "altcoin-collateral" ? "high" : "low",
        routeType: "lending",
        protocolTags: ["Morpho", "Base"],
        executionReadiness: "preview_only" as const,
        planner: "morpho" as const,
        plannerArgs: {
          marketKey: topMarket.uniqueKey,
        },
        source: "live" as const,
        routeLabel: `Morpho lending (${topMarket.title})`,
        riskSummary:
          topMarket.collateralRiskClass === "altcoin-collateral"
            ? "Yield depends on a market backed by altcoin collateral."
            : "Yield depends on a market backed by blue-chip collateral.",
        evidence: [
          { label: "Route type", value: "Morpho lending" },
          {
            label: "Supply APY",
            value: `${(Number(topMarket.state.supplyApy ?? 0) * 100).toFixed(2)}%`,
          },
          {
            label: "Available liquidity",
            value: `$${Number(topMarket.state.liquidityAssetsUsd ?? 0).toFixed(2)}`,
          },
          { label: "Collateral class", value: topMarket.collateralRiskClass },
        ],
      });
    }
  } else {
    warnings.push("Morpho recommendations were unavailable.");
  }

  if (fxSaveMetrics.status !== "fulfilled") {
    warnings.push("fxSAVE config lookup was unavailable. Using the reference route only.");
  }

  const ranked = [...opportunities].sort((left, right) => {
    const leftPenalty = left.riskLevel === "low" ? 0 : left.riskLevel === "medium" ? 3 : 8;
    const rightPenalty = right.riskLevel === "low" ? 0 : right.riskLevel === "medium" ? 3 : 8;
    return right.expectedReturn - rightPenalty - (left.expectedReturn - leftPenalty);
  });

  return {
    opportunities: ranked,
    topRoute: ranked[0] ?? null,
    source: warnings.length > 0 ? ("mixed" as const) : ("live" as const),
    warnings,
    message:
      warnings.length > 0
        ? "Yield routing is live but partial. One or more external route sources were unavailable."
        : "Yield routing is built from the live Morpho fxUSD vault, live Morpho lending markets, and the fxSAVE reference route. Hydrex APRs are intentionally excluded for now.",
  };
}

export async function compareYieldRoutes(input?: PortfolioTargetInput) {
  const result = await getYieldOpportunities(input);

  return {
    routes: result.opportunities,
    source: result.source,
    warnings: result.warnings ?? [],
    message: result.message,
  };
}
