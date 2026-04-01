import { erc20BalanceOf, erc20TotalSupply } from "./base-rpc.js";
import { HYDREX_SCRIPT, runPythonJson, sleep, toErrorMessage, withCache } from "./shared.js";

type HydrexStrategy = {
  address: string;
  title: string;
  childApr: number;
  tvlUsd: number;
  riskLevel: number;
  farmingType: string;
  pairTokenSymbol?: string;
  depositTokenSymbol: string;
  depositTokenDecimals: number;
  riskDescription?: string;
  score?: number;
  reasons?: string[];
};

export async function getHydrexRecommendations(limit = 3) {
  return withCache(`hydrex:recommend:${limit}`, 30_000, async () => {
    const result = await runPythonJson(
      HYDREX_SCRIPT,
      [
        "recommend",
        "--deposit-token",
        "fxUSD",
        "--limit",
        String(limit),
      ],
      { retries: 1, retryDelayMs: 900 },
    );

    return {
      source: "live" as const,
      strategies: (result.top ?? []) as HydrexStrategy[],
    };
  });
}

export async function getHydrexPositions(wallet: string) {
  return withCache(`hydrex:positions:${wallet.toLowerCase()}`, 30_000, async () => {
    const discovery = await runPythonJson(
      HYDREX_SCRIPT,
      [
        "discover",
        "--deposit-token",
        "fxUSD",
      ],
      { retries: 1, retryDelayMs: 900 },
    );
    const strategies = (discovery.strategies ?? []) as HydrexStrategy[];
    const positions = [];
    const warnings: string[] = [];

    for (let index = 0; index < strategies.length; index += 1) {
      const strategy = strategies[index];

      try {
        const currentLpShares = await erc20BalanceOf(strategy.address, wallet);
        if (currentLpShares === 0n) {
          continue;
        }

        const currentTotalSupply = await erc20TotalSupply(strategy.address);
        if (currentTotalSupply === 0n) {
          warnings.push(`Hydrex vault ${strategy.title} returned zero total supply and was skipped.`);
          continue;
        }

        const shareRatio = Number(currentLpShares) / Number(currentTotalSupply);
        const positionValueUsd = Number((shareRatio * Number(strategy.tvlUsd ?? 0)).toFixed(2));

        positions.push({
          id: `hydrex-${strategy.address.toLowerCase()}`,
          route: strategy.title,
          protocol: "Hydrex",
          depositTokenSymbol: strategy.depositTokenSymbol,
          positionValueUsd,
          currentLpShares: currentLpShares.toString(),
          currentTotalSupply: currentTotalSupply.toString(),
          apr: Number(strategy.childApr ?? 0),
          riskLevel: Number(strategy.riskLevel ?? 0),
          farmingType: strategy.farmingType,
          source: "live" as const,
          raw: {
            strategy,
            liveState: {
              currentLpShares: currentLpShares.toString(),
              currentTotalSupply: currentTotalSupply.toString(),
            },
          },
        });
      } catch (error) {
        warnings.push(`Hydrex vault ${strategy.title} was skipped: ${toErrorMessage(error)}`);
      } finally {
        if (index < strategies.length - 1) {
          await sleep(150);
        }
      }
    }

    return {
      source: warnings.length > 0 ? ("mixed" as const) : ("live" as const),
      positions,
      strategies,
      warnings,
    };
  });
}
