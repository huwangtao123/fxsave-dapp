import { getBaseWalletBalances } from "../adapters/base-rpc.js";
import { getFxSaveSharePrice, getLiveLeveragePositions } from "../adapters/fxsdk-adapter.js";
import { getHydrexPositions } from "../adapters/hydrex-adapter.js";
import { getMorphoPositions } from "../adapters/morpho-adapter.js";
import { formatAmountString } from "../adapters/shared.js";
import {
  type DataSource,
  type LeveragePosition,
  type PortfolioAccountSummary,
  type PortfolioSnapshot,
  type RiskLevel,
  type YieldPosition,
  getSeedLeveragePositions,
  getSeedPortfolio,
} from "../storage/memory-store.js";
import {
  resolvePortfolioTarget,
  type PortfolioTargetInput,
  type ResolvedPortfolioTarget,
} from "./portfolio-target-service.js";

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function demoPortfolio(
  label?: string,
  wallets?: string[],
  portfolioName?: string,
): PortfolioSnapshot {
  const seed = getSeedPortfolio();

  return {
    ...seed,
    wallet: label ?? seed.wallet,
    wallets: wallets ?? [],
    portfolioName,
    accounts: [
      {
        wallet: label ?? seed.wallet,
        totalValueUsd: seed.totalValueUsd,
        yieldValueUsd: seed.yieldValueUsd,
        leverageEquityUsd: seed.leverageEquityUsd,
        idleFxUsd: seed.idleFxUsd,
        riskLevel: seed.riskLevel,
        source: "seed",
      },
    ],
    books: {
      yield: {
        totalValueUsd: seed.yieldValueUsd,
        positions: [],
      },
      leverage: {
        totalEquityUsd: seed.leverageEquityUsd,
        positions: getSeedLeveragePositions(),
      },
    },
    balances: {
      fxUSD: seed.idleFxUsd,
      USDC: 0,
      fxSAVE: 0,
    },
    source: "seed" as const,
    message:
      "No live wallet was provided. Returning the seeded demo portfolio so the product surface still has a useful shape.",
  };
}

function mergeRiskLevels(levels: RiskLevel[]): RiskLevel {
  if (levels.includes("high")) {
    return "high";
  }
  if (levels.includes("medium")) {
    return "medium";
  }
  return "low";
}

function mergeSources(sources: DataSource[]): DataSource {
  if (sources.includes("mixed")) {
    return "mixed";
  }
  if (sources.every((item) => item === "live")) {
    return "live";
  }
  if (sources.every((item) => item === "seed")) {
    return "seed";
  }
  return "mixed";
}

async function getWalletPortfolioOverview(wallet: string): Promise<PortfolioSnapshot> {
  const results = await Promise.allSettled([
    getBaseWalletBalances(wallet),
    getFxSaveSharePrice(),
    getHydrexPositions(wallet),
    getMorphoPositions(wallet),
    getLiveLeveragePositions(wallet),
  ]);

  const warnings: string[] = [];
  const balances =
    results[0].status === "fulfilled"
      ? results[0].value
      : (() => {
          warnings.push("Base wallet balances were unavailable.");
          return null;
        })();
  const fxSaveMetrics =
    results[1].status === "fulfilled"
      ? results[1].value
      : (() => {
          warnings.push("fxSAVE share price was unavailable.");
          return null;
        })();
  const hydrex =
    results[2].status === "fulfilled"
      ? results[2].value
      : (() => {
          warnings.push("Hydrex positions were unavailable.");
          return { source: "mixed" as const, positions: [], strategies: [], warnings: [] };
        })();
  const morpho =
    results[3].status === "fulfilled"
      ? results[3].value
      : (() => {
          warnings.push("Morpho positions were unavailable.");
          return { source: "mixed" as const, positions: [], warnings: [] };
        })();
  const leverage =
    results[4].status === "fulfilled"
      ? results[4].value
      : (() => {
          warnings.push("Mainnet leverage positions were unavailable.");
          return { source: "mixed" as const, positions: [], warnings: [] };
        })();

  if (leverage.warnings?.length) {
    warnings.push(...leverage.warnings);
  }
  if (hydrex.warnings?.length) {
    warnings.push(...hydrex.warnings);
  }
  if (morpho.warnings?.length) {
    warnings.push(...morpho.warnings);
  }

  const partialBalances =
    balances ?? {
      fxUsdBalance: 0,
      usdcBalance: 0,
      fxSaveBalance: 0,
    };
  const hasOtherLiveData =
    Boolean(fxSaveMetrics) ||
    hydrex.positions.length > 0 ||
    morpho.positions.length > 0 ||
    leverage.positions.length > 0;

  if (!balances && !hasOtherLiveData) {
    const fallback = demoPortfolio(wallet, [wallet]);
    return {
      ...fallback,
      source: "mixed" as const,
      warnings,
      message:
        "Live adapters failed before a portfolio snapshot could be built. Falling back to the seeded demo portfolio.",
    };
  }

  const fxSaveAssetsUsd = fxSaveMetrics
    ? Number((partialBalances.fxSaveBalance * fxSaveMetrics.sharePrice).toFixed(2))
    : partialBalances.fxSaveBalance;
  const hydrexValueUsd = hydrex.positions.reduce(
    (total: number, position: { positionValueUsd: number }) => total + position.positionValueUsd,
    0,
  );
  const morphoValueUsd = morpho.positions.reduce(
    (total: number, position: { supplyAssetsUsd: number }) => total + position.supplyAssetsUsd,
    0,
  );
  const leverageEquityUsd = leverage.positions.reduce(
    (total: number, position) => total + (position.approximateEquityUsd ?? 0),
    0,
  );
  const idleFxUsd = partialBalances.fxUsdBalance;
  const cashUsd = partialBalances.usdcBalance;
  const yieldValueUsd = Number((fxSaveAssetsUsd + hydrexValueUsd + morphoValueUsd).toFixed(2));
  const totalValueUsd = Number((yieldValueUsd + leverageEquityUsd + idleFxUsd + cashUsd).toFixed(2));

  const hasHighLeverage = leverage.positions.some((position) => position.leverage >= 3.5);
  const hasAnyLeverage = leverage.positions.length > 0;
  const riskLevel: RiskLevel = hasHighLeverage ? "high" : hasAnyLeverage ? "medium" : "low";

  const yieldPositions: YieldPosition[] = [];
  if (partialBalances.fxSaveBalance > 0) {
    yieldPositions.push({
      id: "fxsave-wallet-balance",
      ownerWallet: wallet,
      protocol: "fxSAVE",
      route: "fxSAVE core route",
      positionValueUsd: fxSaveAssetsUsd,
      shares: formatAmountString(partialBalances.fxSaveBalance),
      source: "live",
    });
  }
  yieldPositions.push(
    ...hydrex.positions.map((position: YieldPosition) => ({ ...position, ownerWallet: wallet })),
  );
  yieldPositions.push(
    ...morpho.positions.map((position: YieldPosition) => ({ ...position, ownerWallet: wallet })),
  );

  return {
    wallet,
    wallets: [wallet],
    accounts: [
      {
        wallet,
        totalValueUsd,
        yieldValueUsd,
        leverageEquityUsd: Number(leverageEquityUsd.toFixed(2)),
        idleFxUsd: Number(idleFxUsd.toFixed(6)),
        riskLevel,
        source: warnings.length > 0 ? ("mixed" as const) : ("live" as const),
      },
    ],
    totalValueUsd,
    yieldValueUsd,
    leverageEquityUsd: Number(leverageEquityUsd.toFixed(2)),
    idleFxUsd: Number(idleFxUsd.toFixed(6)),
    riskLevel,
    source: warnings.length > 0 ? ("mixed" as const) : ("live" as const),
    balances: {
      fxUSD: Number(idleFxUsd.toFixed(6)),
      USDC: Number(cashUsd.toFixed(6)),
      fxSAVE: Number(partialBalances.fxSaveBalance.toFixed(6)),
    },
    books: {
      yield: {
        totalValueUsd: yieldValueUsd,
        positions: yieldPositions,
      },
      leverage: {
        totalEquityUsd: Number(leverageEquityUsd.toFixed(2)),
        positions: leverage.positions.map((position) => ({
          ...position,
          ownerWallet: wallet,
        })),
      },
    },
    warnings,
    message:
      warnings.length > 0
        ? "Portfolio snapshot is live but partial. Some adapters fell back or returned no data."
        : "Portfolio snapshot is built from live adapters across Base yield and mainnet leverage surfaces.",
  };
}

function mergeSnapshots(
  target: ResolvedPortfolioTarget,
  snapshots: PortfolioSnapshot[],
): PortfolioSnapshot {
  const balances = snapshots.reduce(
    (total, snapshot) => ({
      fxUSD: Number((total.fxUSD + snapshot.balances.fxUSD).toFixed(6)),
      USDC: Number((total.USDC + snapshot.balances.USDC).toFixed(6)),
      fxSAVE: Number((total.fxSAVE + snapshot.balances.fxSAVE).toFixed(6)),
    }),
    { fxUSD: 0, USDC: 0, fxSAVE: 0 },
  );

  const yieldPositions = snapshots.flatMap((snapshot) =>
    snapshot.books.yield.positions.map((position) => ({
      ...position,
      id: `${snapshot.wallet}:${position.id}`,
      ownerWallet: position.ownerWallet ?? snapshot.wallet,
    })),
  );
  const leveragePositions = snapshots.flatMap((snapshot) =>
    snapshot.books.leverage.positions.map((position) => ({
      ...position,
      id: `${snapshot.wallet}:${position.id}`,
      ownerWallet: position.ownerWallet ?? snapshot.wallet,
    })),
  );
  const warnings = snapshots.flatMap((snapshot) =>
    (snapshot.warnings ?? []).map((warning) => `[${shortAddress(snapshot.wallet)}] ${warning}`),
  );

  const riskLevel = mergeRiskLevels(snapshots.map((snapshot) => snapshot.riskLevel));
  const accounts: PortfolioAccountSummary[] = snapshots.map((snapshot) => ({
    wallet: snapshot.wallets?.[0] ?? snapshot.wallet,
    totalValueUsd: snapshot.totalValueUsd,
    yieldValueUsd: snapshot.yieldValueUsd,
    leverageEquityUsd: snapshot.leverageEquityUsd,
    idleFxUsd: snapshot.idleFxUsd,
    riskLevel: snapshot.riskLevel,
    source: snapshot.source,
  }));

  return {
    wallet: target.label,
    wallets: target.wallets,
    portfolioName: target.portfolioName,
    accounts,
    totalValueUsd: Number(
      snapshots.reduce((sum, snapshot) => sum + snapshot.totalValueUsd, 0).toFixed(2),
    ),
    yieldValueUsd: Number(
      snapshots.reduce((sum, snapshot) => sum + snapshot.yieldValueUsd, 0).toFixed(2),
    ),
    leverageEquityUsd: Number(
      snapshots.reduce((sum, snapshot) => sum + snapshot.leverageEquityUsd, 0).toFixed(2),
    ),
    idleFxUsd: Number(snapshots.reduce((sum, snapshot) => sum + snapshot.idleFxUsd, 0).toFixed(6)),
    riskLevel,
    source: mergeSources(snapshots.map((snapshot) => snapshot.source)),
    balances,
    books: {
      yield: {
        totalValueUsd: Number(
          snapshots.reduce((sum, snapshot) => sum + snapshot.books.yield.totalValueUsd, 0).toFixed(2),
        ),
        positions: yieldPositions,
      },
      leverage: {
        totalEquityUsd: Number(
          snapshots
            .reduce((sum, snapshot) => sum + snapshot.books.leverage.totalEquityUsd, 0)
            .toFixed(2),
        ),
        positions: leveragePositions,
      },
    },
    warnings,
    message:
      warnings.length > 0
        ? `Portfolio snapshot is aggregated across ${target.wallets.length} wallets, but some wallet reads were partial.`
        : `Portfolio snapshot is aggregated across ${target.wallets.length} wallets.`,
  };
}

export async function getPortfolioOverview(input?: PortfolioTargetInput): Promise<PortfolioSnapshot> {
  const target = await resolvePortfolioTarget(input);

  if (target.wallets.length === 0) {
    return demoPortfolio(target.label, target.wallets, target.portfolioName);
  }

  if (target.wallets.length === 1) {
    const snapshot = await getWalletPortfolioOverview(target.wallets[0]);
    return {
      ...snapshot,
      wallet: target.label,
      wallets: target.wallets,
      portfolioName: target.portfolioName,
      accounts: snapshot.accounts.map((account) => ({
        ...account,
        wallet: target.wallets[0],
      })),
      message: target.portfolioName
        ? `${snapshot.message} Saved portfolio: ${target.portfolioName}.`
        : snapshot.message,
    };
  }

  const snapshots = await Promise.all(target.wallets.map((wallet) => getWalletPortfolioOverview(wallet)));
  return mergeSnapshots(target, snapshots);
}

export async function getYieldBook(input?: PortfolioTargetInput) {
  const portfolio = await getPortfolioOverview(input);

  return {
    wallet: portfolio.wallet,
    wallets: portfolio.wallets,
    portfolioName: portfolio.portfolioName,
    totalValueUsd: portfolio.books.yield.totalValueUsd,
    idleFxUsd: portfolio.idleFxUsd,
    balances: portfolio.balances,
    positions: portfolio.books.yield.positions,
    source: portfolio.source,
    warnings: portfolio.warnings ?? [],
    message:
      portfolio.books.yield.positions.length > 0
        ? "Yield Book is derived from the current portfolio snapshot."
        : "Yield Book has no active positions in the current portfolio snapshot.",
  };
}

export async function getLeverageBook(input?: PortfolioTargetInput) {
  const portfolio = await getPortfolioOverview(input);

  return {
    wallet: portfolio.wallet,
    wallets: portfolio.wallets,
    portfolioName: portfolio.portfolioName,
    totalEquityUsd: portfolio.books.leverage.totalEquityUsd,
    positions: portfolio.books.leverage.positions,
    source: portfolio.source,
    warnings: portfolio.warnings ?? [],
    message:
      portfolio.books.leverage.positions.length > 0
        ? "Leverage Book is derived from the current portfolio snapshot."
        : "Leverage Book has no active positions in the current portfolio snapshot.",
  };
}
