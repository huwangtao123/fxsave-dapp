import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const asyncCache = new Map<string, { expiresAt: number; value: unknown }>();

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
export const BASE_RPC_URL = "https://mainnet.base.org";
export const MAINNET_RPC_URL = "https://ethereum-rpc.publicnode.com";
export const BASE_RPC_URLS = [
  BASE_RPC_URL,
  "https://base-rpc.publicnode.com",
  "https://base.llamarpc.com",
];
export const MAINNET_RPC_URLS = [MAINNET_RPC_URL, "https://eth.llamarpc.com"];
export const FXUSD_BASE_ADDRESS = "0x55380fe7A1910dFf29A47B622057ab4139DA42C5";
export const USDC_BASE_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FXSAVE_BASE_ADDRESS = "0x273f20fa9fbe803e5d6959add9582dac240ec3be";

export const HYDREX_SCRIPT =
  "/Users/taowang/workspace/skills/fxsave-dapp/skill/scripts/fxusd_hydrex.py";
export const MORPHO_SCRIPT =
  "/Users/taowang/workspace/skills/fxsave-dapp/skill/scripts/fxusd_morpho.py";
export const FXUSD_CLI_SCRIPT =
  "/Users/taowang/workspace/skills/fxsave-dapp/skill/scripts/fxusd_cli.py";

type PythonJsonOptions = {
  retries?: number;
  retryDelayMs?: number;
};

export function isEvmAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

export function isLiveWallet(wallet?: string): wallet is string {
  return Boolean(wallet && isEvmAddress(wallet) && wallet.toLowerCase() !== ZERO_ADDRESS.toLowerCase());
}

export function formatUnitsToNumber(value: bigint | number | string, decimals: number): number {
  const normalized = typeof value === "bigint" ? value : BigInt(value);
  const divisor = 10n ** BigInt(decimals);
  const whole = normalized / divisor;
  const fraction = normalized % divisor;
  const fractionString = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
  return Number(fractionString ? `${whole}.${fractionString}` : whole.toString());
}

export function formatAmountString(value: number, decimals = 6): string {
  if (!Number.isFinite(value) || value <= 0) {
    return "0";
  }

  return value.toFixed(decimals).replace(/\.?0+$/, "");
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return String(error);
}

function parseJsonError(text: string): string | null {
  try {
    const parsed = JSON.parse(text) as { error?: unknown };
    if (typeof parsed.error === "string" && parsed.error.length > 0) {
      return parsed.error;
    }
  } catch {
    return null;
  }

  return null;
}

function extractExecErrorMessage(error: unknown): string {
  if (!error || typeof error !== "object") {
    return toErrorMessage(error);
  }

  const stdout = "stdout" in error && typeof error.stdout === "string" ? error.stdout.trim() : "";
  const stderr = "stderr" in error && typeof error.stderr === "string" ? error.stderr.trim() : "";
  const parsedStdoutError = stdout ? parseJsonError(stdout) : null;

  if (parsedStdoutError) {
    return parsedStdoutError;
  }

  if (stderr.length > 0) {
    return stderr;
  }

  if (stdout.length > 0) {
    return stdout;
  }

  return toErrorMessage(error);
}

function shouldRetryProcessError(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("429") ||
    normalized.includes("too many requests") ||
    normalized.includes("timed out") ||
    normalized.includes("timeout") ||
    normalized.includes("service unavailable") ||
    normalized.includes("temporarily unavailable")
  );
}

export async function withCache<T>(
  cacheKey: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const cached = asyncCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return cached.value as T;
  }

  const value = await loader();
  asyncCache.set(cacheKey, { expiresAt: now + ttlMs, value });
  return value;
}

export async function runPythonJson(
  script: string,
  args: string[],
  options: PythonJsonOptions = {},
): Promise<any> {
  const retries = options.retries ?? 0;
  const retryDelayMs = options.retryDelayMs ?? 800;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const { stdout } = await execFileAsync("python3", [script, ...args], {
        maxBuffer: 10 * 1024 * 1024,
      });
      return JSON.parse(stdout);
    } catch (error) {
      const message = extractExecErrorMessage(error);

      if (attempt < retries && shouldRetryProcessError(message)) {
        await sleep(retryDelayMs * (attempt + 1));
        continue;
      }

      const scriptName = script.split("/").pop() ?? script;
      const commandName = args[0] ?? "command";
      throw new Error(`${scriptName} ${commandName} failed: ${message}`);
    }
  }

  throw new Error("runPythonJson exhausted retries unexpectedly.");
}
