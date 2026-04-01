import { isEvmAddress } from "../adapters/shared.js";
import { getSavedPortfolio } from "../storage/portfolio-registry.js";

export type PortfolioTargetInput =
  | string
  | {
      wallet?: string;
      wallets?: string[];
      portfolio?: string;
    }
  | undefined;

export type ResolvedPortfolioTarget = {
  label: string;
  wallets: string[];
  portfolioName?: string;
  mode: "seed" | "wallet" | "wallets" | "portfolio";
};

function normalizeWallets(wallets: string[]): string[] {
  const deduped = new Set<string>();

  for (const wallet of wallets) {
    const normalized = wallet.trim();
    if (isEvmAddress(normalized)) {
      deduped.add(normalized);
    }
  }

  return [...deduped];
}

function countLabel(count: number): string {
  return count === 1 ? "1 wallet" : `${count} wallets`;
}

export async function resolvePortfolioTarget(
  input?: PortfolioTargetInput,
): Promise<ResolvedPortfolioTarget> {
  const normalized =
    typeof input === "string"
      ? {
          wallet: input,
        }
      : input ?? {};

  if (normalized.portfolio) {
    const saved = await getSavedPortfolio(normalized.portfolio);
    if (!saved) {
      throw new Error(`Saved portfolio "${normalized.portfolio}" was not found.`);
    }

    const wallets = normalizeWallets(saved.wallets);
    if (wallets.length === 0) {
      throw new Error(`Saved portfolio "${normalized.portfolio}" does not contain any valid wallets.`);
    }

    return {
      label: saved.name,
      wallets,
      portfolioName: saved.name,
      mode: "portfolio",
    };
  }

  const wallets = normalizeWallets([
    ...(normalized.wallet ? [normalized.wallet] : []),
    ...(normalized.wallets ?? []),
  ]);

  if (wallets.length === 0) {
    return {
      label: "Demo portfolio",
      wallets: [],
      mode: "seed",
    };
  }

  return {
    label: wallets.length === 1 ? wallets[0] : countLabel(wallets.length),
    wallets,
    mode: wallets.length === 1 ? "wallet" : "wallets",
  };
}
