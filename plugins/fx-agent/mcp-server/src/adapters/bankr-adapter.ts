import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { toErrorMessage, withCache } from "./shared.js";

type BankrConfig = {
  apiKey?: string;
  apiUrl?: string;
};

type BankrTransaction = {
  to: string;
  chainId: number;
  value?: string;
  data?: string;
  gas?: string;
};

type BankrSubmitResponse = {
  success?: boolean;
  transactionHash?: string;
  status?: string;
  blockNumber?: string;
  gasUsed?: string;
  signer?: string;
  chainId?: number;
  error?: string;
};

const DEFAULT_BANKR_API_URL = "https://api.bankr.bot";

async function readBankrConfigFile(): Promise<BankrConfig> {
  try {
    const path =
      process.env.BANKR_CONFIG?.trim() ||
      join(homedir(), ".bankr", "config.json");
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw) as BankrConfig;
  } catch {
    return {};
  }
}

export async function getBankrCredentials() {
  return withCache("bankr:credentials", 5_000, async () => {
    const fileConfig = await readBankrConfigFile();
    const apiKey = process.env.BANKR_API_KEY?.trim() || fileConfig.apiKey?.trim() || "";
    const apiUrl =
      process.env.BANKR_API_URL?.trim() ||
      fileConfig.apiUrl?.trim() ||
      DEFAULT_BANKR_API_URL;

    return {
      apiKey,
      apiUrl,
      ready: apiKey.startsWith("bk_"),
    };
  });
}

export async function isBankrReady(): Promise<boolean> {
  const credentials = await getBankrCredentials();
  return credentials.ready;
}

export async function submitBankrTransaction(input: {
  transaction: BankrTransaction;
  description: string;
  waitForConfirmation?: boolean;
}) {
  const credentials = await getBankrCredentials();

  if (!credentials.ready) {
    throw new Error("Bankr API key is not configured.");
  }

  const response = await fetch(`${credentials.apiUrl}/agent/submit`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": credentials.apiKey,
    },
    body: JSON.stringify({
      transaction: input.transaction,
      description: input.description,
      waitForConfirmation: input.waitForConfirmation ?? true,
    }),
    signal: AbortSignal.timeout(45_000),
  });

  const payload = (await response.json().catch(() => ({}))) as BankrSubmitResponse;

  if (!response.ok || !payload.success || !payload.transactionHash) {
    throw new Error(
      `Bankr submit failed: ${payload.error ?? `HTTP ${response.status}`} ${payload.status ?? ""}`.trim(),
    );
  }

  return {
    transactionHash: payload.transactionHash,
    status: payload.status ?? "pending",
    blockNumber: payload.blockNumber,
    gasUsed: payload.gasUsed,
    signer: payload.signer,
    chainId: payload.chainId ?? input.transaction.chainId,
  };
}

export function normalizeBankrTransaction(input: {
  to?: unknown;
  chainId: number;
  value?: unknown;
  data?: unknown;
  gas?: unknown;
}) {
  if (typeof input.to !== "string" || !input.to.startsWith("0x")) {
    throw new Error("Execution transaction is missing a valid destination address.");
  }

  const normalized: BankrTransaction = {
    to: input.to,
    chainId: input.chainId,
  };

  if (typeof input.value === "string" && input.value.length > 0) {
    normalized.value = input.value;
  }

  if (typeof input.data === "string" && input.data.length > 0) {
    normalized.data = input.data;
  }

  if (typeof input.gas === "string" && input.gas.length > 0) {
    normalized.gas = input.gas;
  }

  return normalized;
}

export function formatBankrError(error: unknown): string {
  return toErrorMessage(error);
}
