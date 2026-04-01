import {
  BASE_RPC_URLS,
  FXUSD_CLI_SCRIPT,
  HYDREX_SCRIPT,
  MORPHO_SCRIPT,
  runPythonJson,
  withCache,
} from "./shared.js";

export async function buildPlannerPreview(input: {
  planner: "fxsave" | "hydrex" | "morpho";
  wallet: string;
  amount: string;
  vaultAddress?: string;
  marketKey?: string;
}) {
  const cacheKey = [
    "planner-preview",
    input.planner,
    input.wallet.toLowerCase(),
    input.amount,
    input.vaultAddress?.toLowerCase() ?? "",
    input.marketKey?.toLowerCase() ?? "",
  ].join(":");

  return withCache(cacheKey, 30_000, async () => {
    const preferredBaseRpcUrl = BASE_RPC_URLS[1] ?? BASE_RPC_URLS[0];

    if (input.planner === "fxsave") {
      return runPythonJson(FXUSD_CLI_SCRIPT, [
        "mint",
        "--from-address",
        input.wallet,
        "--amount",
        input.amount,
        "--source-token",
        "fxUSD",
      ]);
    }

    if (input.planner === "hydrex") {
      if (!input.vaultAddress) {
        throw new Error("Hydrex preview requires a vault address.");
      }

      return runPythonJson(HYDREX_SCRIPT, [
        "deposit-plan",
        "--from-address",
        input.wallet,
        "--amount",
        input.amount,
        "--deposit-token",
        "fxUSD",
        "--vault-address",
        input.vaultAddress,
        "--rpc-url",
        preferredBaseRpcUrl,
      ]);
    }

    if (!input.marketKey) {
      throw new Error("Morpho preview requires a market key.");
    }

    return runPythonJson(MORPHO_SCRIPT, [
      "supply-plan",
      "--from-address",
      input.wallet,
      "--amount",
      input.amount,
      "--loan-token",
      "fxUSD",
      "--market-key",
      input.marketKey,
      "--rpc-url",
      preferredBaseRpcUrl,
    ]);
  });
}
