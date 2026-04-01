import { buildPlannerPreview } from "../adapters/planner-adapter.js";
import { formatAmountString, toErrorMessage } from "../adapters/shared.js";
import type {
  BestNextActionResponse,
  LeverageOpportunity,
  RecommendationCandidate,
  RecommendationEvidence,
  RiskProfile,
  YieldOpportunity,
} from "../storage/memory-store.js";
import { getLeverageOpportunities } from "./leverage-service.js";
import { getPortfolioOverview } from "./portfolio-service.js";
import { getRiskProfile } from "./risk-service.js";
import {
  resolvePortfolioTarget,
  type PortfolioTargetInput,
} from "./portfolio-target-service.js";
import { getYieldOpportunities } from "./yield-service.js";

type YieldPreviewInsights = {
  evidence: RecommendationEvidence[];
  notes: string[];
  scoreAdjustment: number;
};

function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`;
}

function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`;
}

function describeRisk(level: "low" | "medium" | "high"): string {
  switch (level) {
    case "low":
      return "low";
    case "medium":
      return "moderate";
    case "high":
      return "high";
    default:
      return level;
  }
}

function evidenceValue(evidence: RecommendationEvidence[], label: string): string | null {
  return evidence.find((item) => item.label === label)?.value ?? null;
}

function evidenceValueAny(evidence: RecommendationEvidence[], labels: string[]): string | null {
  for (const label of labels) {
    const value = evidenceValue(evidence, label);
    if (value) {
      return value;
    }
  }

  return null;
}

function apyEvidenceValue(evidence: RecommendationEvidence[]): string | null {
  return evidenceValueAny(evidence, ["Net APY", "Expected APY", "Supply APY"]);
}

function scoreYieldCandidate(
  opportunity: YieldOpportunity,
  idleFxUsd: number,
  profile: RiskProfile,
): number {
  const idleBonus = Math.min(idleFxUsd / 120, 18);
  const liquidityBonus =
    profile.liquidityPreference === opportunity.liquidityProfile
      ? 14
      : opportunity.liquidityProfile === "high"
        ? 10
        : 4;
  const riskBonus =
    profile.yieldPreference === "stable"
      ? opportunity.riskLevel === "low"
        ? 16
        : 6
      : opportunity.riskLevel === "low"
        ? 12
        : 8;

  return opportunity.expectedReturn * 3 + idleBonus + liquidityBonus + riskBonus;
}

function baseYieldEvidence(
  opportunity: YieldOpportunity,
  idleFxUsd: number,
): RecommendationEvidence[] {
  return [
    { label: "Idle fxUSD", value: formatAmountString(idleFxUsd, 6) },
    ...(opportunity.evidence ?? []),
  ];
}

function parseWeiToFloat(value: unknown, decimals = 18): number | null {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }

  const numeric = BigInt(value);
  const divisor = 10n ** BigInt(decimals);
  const whole = numeric / divisor;
  const fraction = numeric % divisor;
  const fractionString = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
  return Number(fractionString ? `${whole}.${fractionString}` : whole.toString());
}

async function getYieldPreviewInsights(
  opportunity: YieldOpportunity,
  wallet: string,
  amount: string,
): Promise<YieldPreviewInsights> {
  if (!opportunity.planner || opportunity.planner === "manual") {
    return { evidence: [], notes: [], scoreAdjustment: 0 };
  }

  try {
    const preview = await buildPlannerPreview({
      planner: opportunity.planner,
      wallet,
      amount,
      vaultAddress: opportunity.plannerArgs?.vaultAddress,
      marketKey: opportunity.plannerArgs?.marketKey,
    });

    if (opportunity.planner === "fxsave") {
      const minOutRaw =
        Object.values(preview.bundleResponse?.result?.minAmountsOut ?? {})[0] ??
        Object.values(preview.bundleResponse?.result?.amountsOut ?? {})[0];
      const inputAmount = Number(amount);
      const minOutAmount = parseWeiToFloat(minOutRaw);
      const entryDragPct =
        minOutAmount && inputAmount > 0 ? Math.max(0, (1 - minOutAmount / inputAmount) * 100) : 0;
      const settlementSeconds = Array.isArray(preview.bundleResponse?.result?.bridgingEstimates)
        ? preview.bundleResponse.result.bridgingEstimates.reduce(
            (sum: number, item: { estimatedSeconds?: number }) =>
              sum + Number(item.estimatedSeconds ?? 0),
            0,
          )
        : 0;

      return {
        evidence: [
          {
            label: "Quoted min fxSAVE out",
            value: minOutAmount !== null ? formatAmountString(minOutAmount, 6) : "n/a",
          },
          { label: "Estimated entry drag", value: formatPercent(entryDragPct) },
          {
            label: "Estimated settlement time",
            value: settlementSeconds > 0 ? `${Math.round(settlementSeconds / 60)}m` : "n/a",
          },
        ],
        notes:
          entryDragPct >= opportunity.expectedReturn
            ? [
                "The current quote drag is larger than one year of the route's quoted carry at this size.",
              ]
            : [],
        scoreAdjustment: -(entryDragPct * 2.2) - (settlementSeconds > 120 ? 2 : 0),
      };
    }

    if (opportunity.planner === "hydrex") {
      const ready = Boolean(preview.executionReadiness?.readyToExecute);
      const hasSufficientBalance = Boolean(preview.executionReadiness?.hasSufficientBalance);
      return {
        evidence: [
          {
            label: "Execution status",
            value: ready ? "Ready" : "Approval needed",
          },
          {
            label: "Current wallet balance",
            value:
              parseWeiToFloat(preview.liveState?.currentTokenBalance) !== null
                ? formatAmountString(parseWeiToFloat(preview.liveState?.currentTokenBalance) ?? 0, 6)
                : "n/a",
          },
        ],
        notes: Array.isArray(preview.riskNotes) ? preview.riskNotes.slice(0, 2) : [],
        scoreAdjustment: (hasSufficientBalance ? 0 : -25) + (ready ? 0 : -1.5),
      };
    }

    const ready = Boolean(preview.executionReadiness?.readyToExecute);
    const hasSufficientBalance = Boolean(preview.executionReadiness?.hasSufficientBalance);
    return {
      evidence: [
        {
          label: "Execution status",
          value: ready ? "Ready" : "Approval needed",
        },
        {
          label: "Current wallet balance",
          value:
            parseWeiToFloat(preview.liveState?.currentTokenBalance) !== null
              ? formatAmountString(parseWeiToFloat(preview.liveState?.currentTokenBalance) ?? 0, 6)
              : "n/a",
        },
      ],
      notes: Array.isArray(preview.riskNotes) ? preview.riskNotes.slice(0, 2) : [],
      scoreAdjustment: (hasSufficientBalance ? 0 : -25) + (ready ? 0 : -1.5),
    };
  } catch (error) {
    return {
      evidence: [
        {
          label: "Preview status",
          value: "Unavailable",
          note: toErrorMessage(error),
        },
      ],
      notes: ["A live preview could not be built for this route."],
      scoreAdjustment: -8,
    };
  }
}

function buildYieldCandidate(
  opportunity: YieldOpportunity,
  idleFxUsd: number,
  profile: RiskProfile,
  previewInsights: YieldPreviewInsights,
): RecommendationCandidate {
  const score =
    scoreYieldCandidate(opportunity, idleFxUsd, profile) + previewInsights.scoreAdjustment;
  const evidence = [
    ...baseYieldEvidence(opportunity, idleFxUsd),
    ...previewInsights.evidence,
  ];
  const routeType = opportunity.routeLabel ?? opportunity.routeType;
  const previewNotes = previewInsights.notes.length > 0 ? ` ${previewInsights.notes.join(" ")}` : "";

  return {
    id: `rec-${opportunity.id}`,
    action: "deploy_idle_fxusd",
    book: "yield",
    title: opportunity.title,
    reason: `${opportunity.title} is being evaluated as a ${routeType.toLowerCase()} route with ${formatPercent(opportunity.expectedReturn)} expected carry, ${opportunity.liquidityProfile} liquidity, and ${describeRisk(opportunity.riskLevel)} risk.${previewNotes}`,
    whyNow: `There is ${formatAmountString(idleFxUsd, 6)} idle fxUSD sitting outside the yield book, and this route fits a ${profile.profileLabel} profile without adding leverage.`,
    expectedUpside: `Estimated ${formatPercent(opportunity.expectedReturn)} annualized carry on the current idle balance.`,
    mainRisk:
      opportunity.riskSummary ??
      (opportunity.riskLevel === "low"
        ? "Yield may compress or route availability may change."
        : "This route pays more, but it adds more strategy risk than the base route."),
    confidence: Number(Math.max(0.12, Math.min(0.92, score / 100)).toFixed(2)),
    score,
    previewPath: [
      "Review the route rationale",
      "Preview approvals for fxUSD",
      "Preview the deposit transaction",
    ],
    protocolTags: opportunity.protocolTags,
    executionReadiness: opportunity.executionReadiness,
    planner: opportunity.planner,
    plannerArgs: {
      ...(opportunity.plannerArgs ?? {}),
      amount: formatAmountString(idleFxUsd, 6),
    },
    source: opportunity.source,
    evidence,
  };
}

function buildHoldCandidate(input: {
  idleFxUsd: number;
  leverageOpportunityScore: number;
  topYieldCandidate?: RecommendationCandidate | null;
}): RecommendationCandidate {
  const weakYieldCase =
    input.idleFxUsd > 0 &&
    input.topYieldCandidate &&
    input.topYieldCandidate.score < 42;
  const score =
    input.idleFxUsd === 0 && input.leverageOpportunityScore < 55
      ? 74
      : weakYieldCase
        ? 54
        : 38;
  const topRouteApy = input.topYieldCandidate
    ? apyEvidenceValue(input.topYieldCandidate.evidence)
    : null;
  const topRouteLiquidity = input.topYieldCandidate
    ? evidenceValueAny(input.topYieldCandidate.evidence, [
        "Available liquidity",
        "Liquidity",
        "Current wallet balance",
      ])
    : null;
  const topRouteDrag = input.topYieldCandidate
    ? evidenceValue(input.topYieldCandidate.evidence, "Estimated entry drag")
    : null;

  const evidence: RecommendationEvidence[] = weakYieldCase
    ? [
        { label: "Idle fxUSD", value: formatAmountString(input.idleFxUsd, 6) },
        {
          label: "Best route considered",
          value: input.topYieldCandidate?.title ?? "n/a",
        },
        ...((input.topYieldCandidate?.evidence ?? []).filter((item) =>
          [
            "Net APY",
            "Expected APY",
            "Supply APY",
            "Estimated entry drag",
            "Vault TVL",
            "Available liquidity",
            "Vault native APY",
            "Rewards APR",
          ].includes(item.label),
        ) as RecommendationEvidence[]),
      ]
    : [{ label: "Idle fxUSD", value: formatAmountString(input.idleFxUsd, 6) }];

  return {
    id: "rec-hold-current-allocation",
    action: "hold_current_allocation",
    book: "portfolio",
    title: "Hold current allocation for now",
    reason: weakYieldCase
      ? `The available deployable balance is too small to justify chasing ${topRouteApy ?? "the current quoted yield"}${topRouteLiquidity ? ` in a route with ${topRouteLiquidity} visible liquidity` : ""}${topRouteDrag ? ` after ${topRouteDrag} entry drag` : ""}.`
      : "The current book is reasonably balanced, and the alternative actions do not clear a high enough bar yet.",
    whyNow: weakYieldCase
      ? "The current deployable balance does not justify churning into another route yet."
      : "The current book is reasonably balanced and the other options do not clear a high enough bar yet.",
    expectedUpside: weakYieldCase
      ? "Avoid unnecessary churn until the available size or route economics improve."
      : "Avoid unnecessary churn and preserve flexibility for a clearer setup.",
    mainRisk: "You may leave some incremental yield on the table while waiting.",
    confidence: score >= 70 ? 0.78 : weakYieldCase ? 0.68 : 0.42,
    score,
    previewPath: ["Review the current book", "Set a watch condition", "Do nothing for now"],
    protocolTags: [],
    executionReadiness: "preview_only",
    planner: "manual",
    source: "reference",
    evidence,
  };
}

function buildLeverageCandidate(opportunity: LeverageOpportunity): RecommendationCandidate {
  return {
    id: `rec-leverage-${opportunity.id}`,
    action: "reduce_leverage_risk",
    book: "leverage",
    title: opportunity.title,
    reason: "The leverage book needs attention before adding fresh yield exposure elsewhere.",
    whyNow: opportunity.whyNow,
    expectedUpside: opportunity.expectedImpact,
    mainRisk: opportunity.mainRisk,
    confidence: opportunity.confidence,
    score: opportunity.riskScore,
    previewPath: [
      "Review the leverage position",
      "Preview the deleveraging step",
      "Review the new risk state",
    ],
    protocolTags: ["Leverage", "Mainnet"],
    executionReadiness: "preview_only",
    planner: "manual",
    source: opportunity.source,
    evidence: opportunity.evidence,
  };
}

function buildComparisonExplanation(
  recommendation: RecommendationCandidate,
  alternative: RecommendationCandidate | null,
): string | undefined {
  if (!alternative) {
    return undefined;
  }

  if (
    recommendation.action === "hold_current_allocation" &&
    alternative.action === "deploy_idle_fxusd"
  ) {
    const drag = evidenceValue(alternative.evidence, "Estimated entry drag");
    const altApy = apyEvidenceValue(alternative.evidence);
    const altLiquidity = evidenceValueAny(alternative.evidence, [
      "Available liquidity",
      "Liquidity",
      "Vault TVL",
    ]);
    const facts = [
      altApy ? `${altApy} quoted carry` : null,
      altLiquidity ? `${altLiquidity} visible liquidity` : null,
      drag ? `${drag} entry drag` : null,
    ]
      .filter(Boolean)
      .join(", ");
    return `Hold beat ${alternative.title} because the current deployable size does not justify the route economics${facts ? ` (${facts})` : ""}.`;
  }

  if (
    recommendation.action === "deploy_idle_fxusd" &&
    alternative.action === "hold_current_allocation"
  ) {
    const apy = apyEvidenceValue(recommendation.evidence);
    return `${recommendation.title} beat holding because the route still clears the churn bar${apy ? ` with ${apy} quoted carry` : ""} for the current idle balance.`;
  }

  if (
    recommendation.action === "deploy_idle_fxusd" &&
    alternative.action === "deploy_idle_fxusd"
  ) {
    const recApy = apyEvidenceValue(recommendation.evidence);
    const altApy = apyEvidenceValue(alternative.evidence);
    return `${recommendation.title} beat ${alternative.title} on the current risk-adjusted ranking${recApy ? ` (${recApy}` : ""}${altApy ? ` vs ${altApy}` : ""}${recApy || altApy ? ")" : ""}.`;
  }

  if (
    recommendation.action === "reduce_leverage_risk" &&
    alternative.action === "deploy_idle_fxusd"
  ) {
    return "Risk reduction won because the leverage book needs attention sooner than the idle cash does.";
  }

  if (
    recommendation.action === "reduce_leverage_risk" &&
    alternative.action === "hold_current_allocation"
  ) {
    return "Risk reduction won because the leverage book is no longer in a clean hold zone for the current profile.";
  }

  if (
    recommendation.action === "hold_current_allocation" &&
    alternative.action === "reduce_leverage_risk"
  ) {
    return "Hold beat deleveraging because the leverage book still sits inside the current profile's working range.";
  }

  return "Compared with the next best option, this path better matches the current portfolio state and risk-reward profile.";
}

export async function getBestNextAction(input: {
  wallet?: string;
  wallets?: string[];
  portfolio?: string;
  profile?: string;
}): Promise<BestNextActionResponse> {
  const targetInput: PortfolioTargetInput = {
    wallet: input.wallet,
    wallets: input.wallets,
    portfolio: input.portfolio,
  };
  const target = await resolvePortfolioTarget(targetInput);
  const portfolio = await getPortfolioOverview(targetInput);
  const yieldState =
    portfolio.idleFxUsd > 0
      ? await getYieldOpportunities(targetInput)
      : {
          opportunities: [] as YieldOpportunity[],
          topRoute: null,
          source: portfolio.source,
          warnings: [] as string[],
          message: "Yield route discovery was skipped because there is no idle fxUSD to deploy.",
        };
  const profile = await getRiskProfile(targetInput, input.profile);
  const leverageState = await getLeverageOpportunities(targetInput, input.profile);
  const candidates: RecommendationCandidate[] = [];
  const warnings = [
    ...(portfolio.warnings ?? []),
    ...(yieldState.warnings ?? []),
    ...(leverageState.warnings ?? []),
  ];
  const idleAmount = formatAmountString(portfolio.idleFxUsd, 6);
  const previewWallet = target.wallets.length === 1 ? target.wallets[0] : null;

  if (portfolio.idleFxUsd > 0) {
    const previewInsights = previewWallet
      ? await Promise.all(
          yieldState.opportunities.map((opportunity) =>
            getYieldPreviewInsights(opportunity, previewWallet, idleAmount),
          ),
        )
      : yieldState.opportunities.map(() => ({
          evidence: [] as RecommendationEvidence[],
          notes: [] as string[],
          scoreAdjustment: 0,
        }));

    for (const [index, opportunity] of yieldState.opportunities.entries()) {
      candidates.push(
        buildYieldCandidate(opportunity, portfolio.idleFxUsd, profile, previewInsights[index]),
      );
    }
  }

  const leverageCandidates = leverageState.opportunities
    .filter((opportunity) => opportunity.suggestedAction !== "hold")
    .map((opportunity) => buildLeverageCandidate(opportunity))
    .sort((left, right) => right.score - left.score);

  if (leverageCandidates[0]) {
    candidates.push(leverageCandidates[0]);
  }

  const topYieldCandidate =
    candidates
      .filter((candidate) => candidate.action === "deploy_idle_fxusd")
      .sort((left, right) => right.score - left.score)[0] ?? null;

  const holdCandidate = buildHoldCandidate({
    idleFxUsd: portfolio.idleFxUsd,
    leverageOpportunityScore:
      candidates.find((candidate) => candidate.action === "reduce_leverage_risk")?.score ?? 0,
    topYieldCandidate,
  });
  candidates.push(holdCandidate);

  const ranked = [...candidates].sort((left, right) => right.score - left.score);
  const recommendation = ranked[0] ?? null;
  const alternative = ranked[1] ?? null;

  if (recommendation) {
    recommendation.whyNotNextBest = buildComparisonExplanation(recommendation, alternative);
  }

  return {
    portfolio,
    profile,
    recommendation,
    alternative,
    candidates: ranked,
    source:
      warnings.length > 0
        ? "mixed"
        : portfolio.source === "seed"
          ? "seed"
          : "live",
    warnings,
    message:
      warnings.length > 0
        ? "Recommendation engine is live but partial. Some adapters fell back or returned no data."
        : portfolio.source === "seed"
          ? "Recommendation engine is running in demo mode because no live wallet was provided."
          : target.wallets.length > 1
            ? "Recommendation engine is built from the aggregated portfolio across the selected wallets."
            : "Recommendation engine is built from live portfolio, yield, leverage, and preview inputs.",
  };
}
