import {
  MORPHO_SCRIPT,
  formatUnitsToNumber,
  sleep,
  toErrorMessage,
  runPythonJson,
  withCache,
} from "./shared.js";

type MorphoMarket = {
  uniqueKey: string;
  title: string;
  lltvPercent: number;
  collateralRiskClass: string;
  state: {
    supplyApy: number;
    supplyAssetsUsd: number;
    borrowAssetsUsd: number;
    liquidityAssetsUsd: number;
    utilization: number;
  };
  reasons?: string[];
  score?: number;
};

export type MorphoVault = {
  address: string;
  name: string;
  symbol: string;
  assetSymbol: string;
  totalAssets: number;
  totalAssetsUsd: number;
  liquidity: number;
  liquidityUsd: number;
  netApy: number;
  netApyExcludingRewards: number;
  rewardsApy: number;
  performanceFee: number;
  managementFee: number;
  curatorAddress: string;
  description: string;
  source: "live";
};

const MORPHO_GRAPHQL_URL = "https://blue-api.morpho.org/graphql";
const MORPHO_BASE_CHAIN_ID = 8453;
const FXUSD_AGENTIC_VAULT_ADDRESS = "0x85DfBE8C834aE0451613E58604E6E165Abb5c4Db";

const VAULT_QUERY = `
  query Vault($address: String!, $chainId: Int!) {
    vaultV2ByAddress(address: $address, chainId: $chainId) {
      address
      name
      symbol
      totalAssets
      totalAssetsUsd
      liquidity
      liquidityUsd
      netApy
      netApyExcludingRewards
      performanceFee
      managementFee
      asset {
        symbol
        decimals
      }
      curator {
        address
      }
      metadata {
        description
      }
    }
  }
`;

type GraphqlEnvelope<T> = {
  data?: T;
  errors?: Array<{ message?: string }>;
};

async function requestMorphoGraphql<T>(
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  let lastError: Error | null = null;

  for (const delayMs of [0, 400, 1000]) {
    if (delayMs > 0) {
      await sleep(delayMs);
    }

    try {
      const response = await fetch(MORPHO_GRAPHQL_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "user-agent": "fx-agent/0.1",
        },
        body: JSON.stringify({ query, variables }),
      });

      if (!response.ok) {
        throw new Error(`Morpho GraphQL HTTP ${response.status}`);
      }

      const payload = (await response.json()) as GraphqlEnvelope<T>;
      if (payload.errors && payload.errors.length > 0) {
        throw new Error(
          payload.errors.map((error) => error.message ?? "Unknown GraphQL error").join("; "),
        );
      }

      if (!payload.data) {
        throw new Error("Morpho GraphQL returned no data.");
      }

      return payload.data;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(toErrorMessage(error));
    }
  }

  throw lastError ?? new Error("Morpho GraphQL request failed.");
}

export async function getMorphoRecommendations(limit = 3) {
  return withCache(`morpho:recommend:${limit}`, 30_000, async () => {
    const result = await runPythonJson(
      MORPHO_SCRIPT,
      [
        "recommend",
        "--loan-token",
        "fxUSD",
        "--limit",
        String(limit),
      ],
      { retries: 1, retryDelayMs: 900 },
    );

    return {
      source: "live" as const,
      markets: (result.top ?? []) as MorphoMarket[],
    };
  });
}

export async function getMorphoAgenticVault() {
  return withCache("morpho:vault:fxusd-agentic", 30_000, async () => {
    const result = await requestMorphoGraphql<{
      vaultV2ByAddress: {
        address: string;
        name: string;
        symbol: string;
        totalAssets: string;
        totalAssetsUsd: number | null;
        liquidity: string;
        liquidityUsd: number | null;
        netApy: number | null;
        netApyExcludingRewards: number | null;
        performanceFee: number;
        managementFee: number;
        asset: {
          symbol: string;
          decimals: number;
        };
        curator: {
          address: string;
        };
        metadata: {
          description: string | null;
        } | null;
      } | null;
    }>(VAULT_QUERY, {
      address: FXUSD_AGENTIC_VAULT_ADDRESS,
      chainId: MORPHO_BASE_CHAIN_ID,
    });

    const vault = result.vaultV2ByAddress;
    if (!vault) {
      throw new Error("Morpho fxUSD agentic vault was not found.");
    }

    const netApy = Number(vault.netApy ?? 0);
    const nativeApy = Number(vault.netApyExcludingRewards ?? 0);

    return {
      source: "live" as const,
      vault: {
        address: vault.address,
        name: vault.name,
        symbol: vault.symbol,
        assetSymbol: vault.asset.symbol,
        totalAssets: formatUnitsToNumber(vault.totalAssets, vault.asset.decimals),
        totalAssetsUsd: Number(vault.totalAssetsUsd ?? 0),
        liquidity: formatUnitsToNumber(vault.liquidity, vault.asset.decimals),
        liquidityUsd: Number(vault.liquidityUsd ?? 0),
        netApy,
        netApyExcludingRewards: nativeApy,
        rewardsApy: Math.max(0, netApy - nativeApy),
        performanceFee: Number(vault.performanceFee ?? 0),
        managementFee: Number(vault.managementFee ?? 0),
        curatorAddress: vault.curator.address,
        description: vault.metadata?.description ?? "",
        source: "live" as const,
      } satisfies MorphoVault,
    };
  });
}

export async function getMorphoPositions(wallet: string) {
  return withCache(`morpho:positions:${wallet.toLowerCase()}`, 30_000, async () => {
    const result = await runPythonJson(
      MORPHO_SCRIPT,
      [
        "position-reads",
        "--from-address",
        wallet,
        "--loan-token",
        "fxUSD",
      ],
      { retries: 1, retryDelayMs: 900 },
    );
    const positions = (result.positions ?? []).map((position: any) => ({
      id: `morpho-${String(position.market?.uniqueKey).toLowerCase()}`,
      protocol: "Morpho",
      route: position.market?.title,
      marketKey: position.market?.uniqueKey,
      supplyAssetsUsd: Number(position.graphState?.supplyAssetsUsd ?? 0),
      borrowAssetsUsd: Number(position.graphState?.borrowAssetsUsd ?? 0),
      collateralUsd: Number(position.graphState?.collateralUsd ?? 0),
      healthFactor:
        position.healthFactor === null || position.healthFactor === undefined
          ? null
          : Number(position.healthFactor),
      currentLtvPercent: Number(position.riskMetrics?.currentLtvPercent ?? 0),
      recommendedAction: position.riskMetrics?.recommendedAction,
      source: "live" as const,
      raw: position,
    }));

    return {
      source: "live" as const,
      positions,
      warnings: [] as string[],
    };
  });
}
