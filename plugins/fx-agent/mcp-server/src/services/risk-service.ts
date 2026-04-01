import type { RiskProfile } from "../storage/memory-store.js";
import { getSeedRiskProfile } from "../storage/memory-store.js";
import { assessLeveragePosition } from "./leverage-service.js";
import { getPortfolioOverview } from "./portfolio-service.js";
import {
  resolvePortfolioTarget,
  type PortfolioTargetInput,
} from "./portfolio-target-service.js";

function applyProfileOverride(profile: RiskProfile, override?: string): RiskProfile {
  const normalized = override?.trim().toLowerCase();

  switch (normalized) {
    case "conservative":
      return {
        ...profile,
        profileLabel: "conservative",
        yieldPreference: "stable",
        leveragePreference: "conservative",
        liquidityPreference: "high",
      };
    case "aggressive":
      return {
        ...profile,
        profileLabel: "aggressive",
        yieldPreference: "max",
        leveragePreference: "aggressive",
        liquidityPreference: "low",
      };
    case "balanced":
      return {
        ...profile,
        profileLabel: "balanced",
        yieldPreference: "balanced",
        leveragePreference: "moderate",
        liquidityPreference: "high",
      };
    default:
      return profile;
  }
}

export async function getRiskProfile(input?: PortfolioTargetInput, override?: string) {
  const target = await resolvePortfolioTarget(input);
  const baseProfile = getSeedRiskProfile(target.label);
  const profile = applyProfileOverride(baseProfile, override);
  const hasOverride = Boolean(override && override.trim().length > 0);
  const isLive = target.wallets.length > 0;

  return {
    ...profile,
    source: isLive ? ("live" as const) : ("seed" as const),
    message: hasOverride
      ? `Risk profile override applied: ${profile.profileLabel}.`
      : isLive
        ? target.wallets.length > 1 || target.portfolioName
          ? "Risk preferences still use seeded defaults until portfolio-level preference storage exists."
          : "Risk preferences are seeded defaults until wallet-specific profile storage exists."
        : "Risk profile storage still uses seeded preferences.",
  };
}

export async function getPositionAlerts(input?: PortfolioTargetInput) {
  const portfolio = await getPortfolioOverview(input);
  const alerts = [];

  if (portfolio.idleFxUsd > 500) {
    alerts.push({
      severity: "warning",
      book: "yield",
      title: "Idle fxUSD is not earning carry",
      customerImpact:
        "A visible slice of the portfolio is parked in cash instead of the yield book.",
      suggestedAction: "Review the best next action before capital stays idle longer.",
    });
  }

  const leveragePositions = portfolio.books?.leverage?.positions ?? [];
  const leveragePreference = (await getRiskProfile(input)).leveragePreference;
  for (const position of leveragePositions) {
    const assessment = assessLeveragePosition(position, leveragePreference);

    if (assessment.urgency === "high" || assessment.urgency === "medium") {
      alerts.push({
        severity: assessment.urgency === "high" ? "critical" : "warning",
        book: "leverage",
        title: assessment.title,
        customerImpact: assessment.whyNow,
        suggestedAction:
          assessment.suggestedAction === "reduce_now"
            ? "Reduce leverage before adding new exposure elsewhere."
            : "Keep watching this leverage position before adding fresh risk elsewhere.",
      });
    }
  }

  return {
    alerts,
    status: alerts.length > 0 ? "warning" : "ok",
    source: portfolio.source,
    warnings: portfolio.warnings ?? [],
    message:
      alerts.length > 0
        ? "Risk alerts are tied to the current portfolio state."
        : "No immediate risk alert is firing for the current portfolio state.",
  };
}
