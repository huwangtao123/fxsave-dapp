import type {
  LeverageOpportunity,
  LeveragePosition,
  RecommendationEvidence,
  RiskProfile,
  RiskLevel,
} from "../storage/memory-store.js";
import {
  getSeedLeverageOpportunities,
  getSeedLeveragePositions,
} from "../storage/memory-store.js";
import { getPortfolioOverview } from "./portfolio-service.js";
import type { PortfolioTargetInput } from "./portfolio-target-service.js";

type LeveragePreference = RiskProfile["leveragePreference"];

function formatUsd(value?: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }

  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}k`;
  }

  return `$${value.toFixed(2)}`;
}

function formatTokenAmount(value?: number | null, symbol?: string, decimals = 4): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }

  return `${value.toFixed(decimals).replace(/\.?0+$/, "")}${symbol ? ` ${symbol}` : ""}`;
}

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function formatPercent(value?: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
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

function describeProtocolShape(position: LeveragePosition): string {
  const minted =
    position.mintedFxUsd !== null && position.mintedFxUsd !== undefined
      ? `you borrowed ${position.mintedFxUsd.toFixed(2).replace(/\.?0+$/, "")} fxUSD`
      : "you have an active debt position";
  const collateral =
    position.collateralAmount !== null &&
    position.collateralAmount !== undefined &&
    position.collateralToken
      ? ` and locked ${formatTokenAmount(position.collateralAmount, position.collateralToken, 4)}`
      : "";
  const ltv =
    position.ltvPercent !== null && position.ltvPercent !== undefined
      ? `, so the risk level is ${formatRiskLevel(position.ltvPercent)}`
      : "";

  return `${minted}${collateral}${ltv}`;
}

function resolveLeveragePreference(override?: string): LeveragePreference {
  switch (override?.trim().toLowerCase()) {
    case "conservative":
      return "conservative";
    case "aggressive":
      return "aggressive";
    case "balanced":
    default:
      return "moderate";
  }
}

function getBufferPenalty(position: LeveragePosition): number {
  const distance = position.liquidationDistancePct;

  if (distance === null || distance === undefined) {
    return 10;
  }

  if (distance < 12) {
    return 30;
  }
  if (distance < 20) {
    return 22;
  }
  if (distance < 30) {
    return 14;
  }
  if (distance < 40) {
    return 6;
  }

  return 0;
}

function getPreferenceAdjustment(preference: LeveragePreference): number {
  switch (preference) {
    case "conservative":
      return 10;
    case "aggressive":
      return -8;
    case "moderate":
    default:
      return 0;
  }
}

function getUrgency(score: number): RiskLevel {
  if (score >= 72) {
    return "high";
  }
  if (score >= 46) {
    return "medium";
  }
  return "low";
}

function getSuggestedAction(urgency: RiskLevel): LeverageOpportunity["suggestedAction"] {
  switch (urgency) {
    case "high":
      return "reduce_now";
    case "medium":
      return "trim_or_watch";
    case "low":
    default:
      return "hold";
  }
}

function buildLeverageEvidence(
  position: LeveragePosition,
  riskScore: number,
): RecommendationEvidence[] {
  return [
    ...(position.ownerWallet
      ? [{ label: "Wallet", value: shortAddress(position.ownerWallet) }]
      : []),
    { label: "Asset", value: position.market },
    { label: "Direction", value: position.side },
    {
      label: "You borrowed",
      value:
        position.mintedFxUsd !== null && position.mintedFxUsd !== undefined
          ? formatTokenAmount(position.mintedFxUsd, "fxUSD", 2)
          : "n/a",
    },
    {
      label: "You locked",
      value: formatTokenAmount(position.collateralAmount, position.collateralToken, 4),
    },
    {
      label: "Risk level",
      value: formatRiskLevel(position.ltvPercent),
    },
    { label: "Position leverage", value: `${position.leverage.toFixed(2)}x` },
    {
      label: "Safety buffer",
      value: formatPercent(position.liquidationDistancePct),
      note:
        position.liquidationDistancePct === null || position.liquidationDistancePct === undefined
          ? "The live safety buffer is unavailable right now, so the system is using a tighter risk bar."
          : undefined,
    },
    { label: "Approx. equity", value: formatUsd(position.approximateEquityUsd) },
    { label: "Risk score", value: String(riskScore) },
  ];
}

export function assessLeveragePosition(
  position: LeveragePosition,
  preference: LeveragePreference = "moderate",
): LeverageOpportunity {
  const leverageComponent = position.leverage * 18;
  const bufferPenalty = getBufferPenalty(position);
  const preferenceAdjustment = getPreferenceAdjustment(preference);
  const riskScore = Math.max(
    12,
    Math.min(95, Math.round(leverageComponent + bufferPenalty + preferenceAdjustment)),
  );
  const urgency = getUrgency(riskScore);
  const suggestedAction = getSuggestedAction(urgency);
  const hasBuffer = position.liquidationDistancePct !== null && position.liquidationDistancePct !== undefined;

  const title =
    suggestedAction === "reduce_now"
      ? `Reduce ${position.market} ${position.side} leverage now`
      : suggestedAction === "trim_or_watch"
        ? `Trim or watch ${position.market} ${position.side} leverage`
        : `Hold ${position.market} ${position.side} leverage for now`;

  const ownerPrefix = position.ownerWallet ? `In wallet ${shortAddress(position.ownerWallet)}, ` : "";
  const whyNow =
    suggestedAction === "reduce_now"
      ? hasBuffer
        ? `${ownerPrefix}in this ${position.market} ${position.side} position, ${describeProtocolShape(position)}. The visible safety buffer is only ${formatPercent(position.liquidationDistancePct)}.`
        : `${ownerPrefix}in this ${position.market} ${position.side} position, ${describeProtocolShape(position)}. The live safety buffer is unavailable, so the position deserves a tighter risk bar.`
      : suggestedAction === "trim_or_watch"
        ? hasBuffer
          ? `${ownerPrefix}in this ${position.market} ${position.side} position, ${describeProtocolShape(position)}. The visible safety buffer is ${formatPercent(position.liquidationDistancePct)}. It is not urgent, but it should be watched.`
          : `${ownerPrefix}in this ${position.market} ${position.side} position, ${describeProtocolShape(position)}. It sits above the comfort level for this profile, even though the live safety buffer is unavailable right now.`
        : `${ownerPrefix}in this ${position.market} ${position.side} position, ${describeProtocolShape(position)}. It is still within the current profile's working range.`;

  const expectedImpact =
    suggestedAction === "reduce_now"
      ? "Cut directional risk first and widen the decision window before adding fresh exposure elsewhere."
      : suggestedAction === "trim_or_watch"
        ? "A small trim would widen the buffer, but waiting is still reasonable if the user wants to keep directional exposure."
        : "No immediate change is needed. The position can stay live while the system watches for a clearer risk trigger.";

  const mainRisk =
    suggestedAction === "hold"
      ? "The main risk is adding more leverage before the current position earns more room."
      : "Reducing leverage lowers upside if the market keeps moving in the current direction.";

  const confidence =
    suggestedAction === "reduce_now"
      ? hasBuffer
        ? 0.84
        : 0.74
      : suggestedAction === "trim_or_watch"
        ? hasBuffer
          ? 0.68
          : 0.6
        : 0.55;

  return {
    id: `lev-opportunity-${position.id}`,
    title,
    market: position.market,
    side: position.side,
    suggestedAction,
    urgency,
    riskScore,
    whyNow,
    expectedImpact,
    mainRisk,
    confidence,
    evidence: buildLeverageEvidence(position, riskScore),
    source: position.source,
  };
}

export async function getLeveragePositions(input?: PortfolioTargetInput) {
  const portfolio = await getPortfolioOverview(input);

  if (portfolio.source === "seed") {
    return {
      positions: getSeedLeveragePositions(),
      source: "seed" as const,
      warnings: [] as string[],
      message: "Leverage positions are running in demo mode because no live wallet was provided.",
    };
  }

  return {
    positions: portfolio.books.leverage.positions,
    source: portfolio.source,
    warnings: portfolio.warnings ?? [],
    message:
      portfolio.books.leverage.positions.length > 0
        ? portfolio.wallets && portfolio.wallets.length > 1
          ? "Leverage positions are aggregated across the selected wallets."
          : "Leverage positions are live from fx-sdk reads on Ethereum mainnet."
        : "No live ETH or BTC leverage positions were found for this wallet.",
  };
}

export async function getLeverageOpportunities(
  input?: PortfolioTargetInput,
  profileOverride?: string,
) {
  const positionsState = await getLeveragePositions(input);

  if (positionsState.source === "seed") {
    const opportunities = getSeedLeverageOpportunities();
    return {
      opportunities,
      topOpportunity: opportunities[0] ?? null,
      source: "seed" as const,
      warnings: [] as string[],
      message: "Leverage opportunities are running in demo mode because no live wallet was provided.",
    };
  }
  const preference = resolveLeveragePreference(profileOverride);
  const opportunities = positionsState.positions
    .map((position) => assessLeveragePosition(position, preference))
    .sort((left, right) => right.riskScore - left.riskScore);
  const topOpportunity =
    opportunities.find((item) => item.suggestedAction !== "hold") ?? opportunities[0] ?? null;

  return {
    opportunities,
    topOpportunity,
    source: positionsState.source,
    warnings: positionsState.warnings ?? [],
    message:
      opportunities.length > 0
        ? "Leverage opportunities are derived from the current leverage book."
        : "No leverage position is active right now, so there is no leverage adjustment to suggest.",
  };
}
