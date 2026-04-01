import { FxSdk } from "@aladdindao/fx-sdk";
import type { LeveragePosition } from "../storage/memory-store.js";
import { MAINNET_RPC_URLS, formatUnitsToNumber, toErrorMessage, withCache } from "./shared.js";

type RawPosition = {
  positionId: number;
  rawColls: bigint;
  rawDebts: bigint;
  currentLeverage: number;
  lsdLeverage?: number;
  rawCollsToken: string;
  rawDebtsToken: string;
  rawCollsDecimals: number;
  rawDebtsDecimals: number;
};

function getMainnetSdk(rpcUrl: string): FxSdk {
  return new FxSdk({ rpcUrl, chainId: 1 });
}

let suppressedLogDepth = 0;
let originalConsoleLog: typeof console.log | null = null;

async function withSuppressedFxSdkLogs<T>(loader: () => Promise<T>): Promise<T> {
  if (suppressedLogDepth === 0) {
    originalConsoleLog = console.log;
    console.log = (...args: unknown[]) => {
      const [firstArg] = args;
      if (
        typeof firstArg === "string" &&
        (firstArg.startsWith("poolData-->") || firstArg.startsWith("poolInfo-->"))
      ) {
        return;
      }

      originalConsoleLog?.(...args);
    };
  }

  suppressedLogDepth += 1;

  try {
    return await loader();
  } finally {
    suppressedLogDepth -= 1;
    if (suppressedLogDepth === 0 && originalConsoleLog) {
      console.log = originalConsoleLog;
      originalConsoleLog = null;
    }
  }
}

async function withMainnetRpcFallback<T>(loader: (sdk: FxSdk) => Promise<T>): Promise<T> {
  let lastError: unknown;

  for (const rpcUrl of MAINNET_RPC_URLS) {
    try {
      return await withSuppressedFxSdkLogs(() => loader(getMainnetSdk(rpcUrl)));
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(`fx-sdk mainnet read failed: ${toErrorMessage(lastError)}`);
}

export async function getFxSaveSharePrice() {
  return withCache("fxsdk:fxsave-share-price", 30_000, async () => {
    const config = await withMainnetRpcFallback((sdk) => sdk.getFxSaveConfig());
    const totalSupplyWei = BigInt(config.totalSupplyWei);
    const totalAssetsWei = BigInt(config.totalAssetsWei);
    const sharePrice =
      totalSupplyWei > 0n ? Number(totalAssetsWei) / Number(totalSupplyWei) : 1;

    return {
      source: "live" as const,
      sharePrice,
      config,
    };
  });
}

function mapPosition(
  market: "ETH" | "BTC",
  side: "long" | "short",
  position: RawPosition,
): LeveragePosition {
  const debtToken = position.rawDebtsToken.toUpperCase();
  const collateralToken = position.rawCollsToken.toUpperCase();
  const debtUsd =
    debtToken === "FXUSD"
      ? formatUnitsToNumber(position.rawDebts, position.rawDebtsDecimals)
      : null;
  const collateralAmount = formatUnitsToNumber(position.rawColls, position.rawCollsDecimals);
  const approximateEquityUsd =
    debtUsd !== null && position.currentLeverage > 1
      ? Number((debtUsd / (position.currentLeverage - 1)).toFixed(2))
      : null;
  const collateralUsd =
    debtUsd !== null && approximateEquityUsd !== null
      ? Number((debtUsd + approximateEquityUsd).toFixed(2))
      : null;
  const ltvPercent =
    debtUsd !== null && collateralUsd !== null && collateralUsd > 0
      ? Number(((debtUsd / collateralUsd) * 100).toFixed(2))
      : null;

  return {
    id: `${market.toLowerCase()}-${side}-${position.positionId}`,
    market,
    side,
    leverage: Number(position.currentLeverage.toFixed(2)),
    mintedFxUsd: debtToken === "FXUSD" ? debtUsd : null,
    collateralAmount: Number(collateralAmount.toFixed(8)),
    collateralToken,
    ltvPercent,
    pnlUsd: undefined,
    liquidationDistancePct: null,
    approximateEquityUsd,
    debtUsd,
    source: "live",
  };
}

export async function getLiveLeveragePositions(wallet: string) {
  return withCache(`fxsdk:leverage-positions:${wallet.toLowerCase()}`, 20_000, async () => {
    const requests: Array<{ market: "ETH" | "BTC"; side: "long" | "short" }> = [
      { market: "ETH", side: "long" },
      { market: "ETH", side: "short" },
      { market: "BTC", side: "long" },
      { market: "BTC", side: "short" },
    ];

    const results = await Promise.allSettled(
      requests.map(async ({ market, side }) => {
        const positions = (await withMainnetRpcFallback((sdk) =>
          sdk.getPositions({
            userAddress: wallet,
            market,
            type: side,
          }),
        )) as RawPosition[];

        return positions.map((position) => mapPosition(market, side, position));
      }),
    );

    const positions: LeveragePosition[] = [];
    const warnings: string[] = [];

    for (const result of results) {
      if (result.status === "fulfilled") {
        positions.push(...result.value);
      } else {
        warnings.push(String(result.reason));
      }
    }

    return {
      source: warnings.length > 0 ? ("mixed" as const) : ("live" as const),
      positions,
      warnings,
    };
  });
}
