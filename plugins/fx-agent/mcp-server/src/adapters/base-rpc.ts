import {
  BASE_RPC_URL,
  BASE_RPC_URLS,
  FXSAVE_BASE_ADDRESS,
  FXUSD_BASE_ADDRESS,
  USDC_BASE_ADDRESS,
  formatUnitsToNumber,
  sleep,
  toErrorMessage,
  withCache,
} from "./shared.js";

type RpcResponse = {
  result?: string;
  error?: unknown;
};

async function rpcCall(to: string, data: string, rpcUrl = BASE_RPC_URL): Promise<string> {
  let lastError: unknown;
  const rpcUrls = rpcUrl === BASE_RPC_URL ? BASE_RPC_URLS : [rpcUrl];

  for (const currentRpcUrl of rpcUrls) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(currentRpcUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "eth_call",
            params: [{ to, data }, "latest"],
          }),
          signal: AbortSignal.timeout(10_000),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const payload = (await response.json()) as RpcResponse;

        if (payload.error) {
          throw new Error("RPC payload returned an error.");
        }

        if (!payload.result || !payload.result.startsWith("0x")) {
          throw new Error("Unexpected RPC payload shape.");
        }

        return payload.result;
      } catch (error) {
        lastError = error;
        if (attempt < 1) {
          await sleep(250 * (attempt + 1));
          continue;
        }
      }
    }
  }

  throw new Error(`Base RPC eth_call failed for ${to}: ${toErrorMessage(lastError)}`);
}

export async function erc20BalanceOf(
  contract: string,
  owner: string,
  rpcUrl?: string,
): Promise<bigint> {
  const encodedOwner = owner.slice(2).toLowerCase().padStart(64, "0");
  const result = await rpcCall(contract, `0x70a08231${encodedOwner}`, rpcUrl);
  return BigInt(result);
}

export async function erc20Allowance(
  contract: string,
  owner: string,
  spender: string,
  rpcUrl?: string,
): Promise<bigint> {
  const encodedOwner = owner.slice(2).toLowerCase().padStart(64, "0");
  const encodedSpender = spender.slice(2).toLowerCase().padStart(64, "0");
  const result = await rpcCall(contract, `0xdd62ed3e${encodedOwner}${encodedSpender}`, rpcUrl);
  return BigInt(result);
}

export async function erc20TotalSupply(contract: string, rpcUrl?: string): Promise<bigint> {
  const result = await rpcCall(contract, "0x18160ddd", rpcUrl);
  return BigInt(result);
}

export async function getBaseWalletBalances(wallet: string) {
  return withCache(`base-wallet-balances:${wallet.toLowerCase()}`, 15_000, async () => {
    // These public RPC endpoints rate-limit small bursts aggressively, so keep reads serialized.
    const fxUsdWei = await erc20BalanceOf(FXUSD_BASE_ADDRESS, wallet);
    const usdcWei = await erc20BalanceOf(USDC_BASE_ADDRESS, wallet);
    const fxSaveWei = await erc20BalanceOf(FXSAVE_BASE_ADDRESS, wallet);

    return {
      wallet,
      source: "live" as const,
      fxUsdBalanceWei: fxUsdWei.toString(),
      fxUsdBalance: formatUnitsToNumber(fxUsdWei, 18),
      usdcBalanceWei: usdcWei.toString(),
      usdcBalance: formatUnitsToNumber(usdcWei, 6),
      fxSaveBalanceWei: fxSaveWei.toString(),
      fxSaveBalance: formatUnitsToNumber(fxSaveWei, 18),
    };
  });
}
