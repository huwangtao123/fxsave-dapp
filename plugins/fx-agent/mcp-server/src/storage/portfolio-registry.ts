import { mkdir, readFile, rm, writeFile } from "node:fs/promises";

export type SavedPortfolio = {
  name: string;
  wallets: string[];
  note?: string;
  createdAt: string;
  updatedAt: string;
};

type PortfolioRegistryFile = {
  portfolios: SavedPortfolio[];
};

const REGISTRY_URL = new URL("../../data/portfolios.json", import.meta.url);

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

async function ensureRegistryDir() {
  await mkdir(new URL("./", REGISTRY_URL), { recursive: true });
}

async function readRegistry(): Promise<PortfolioRegistryFile> {
  try {
    const raw = await readFile(REGISTRY_URL, "utf8");
    const parsed = JSON.parse(raw) as Partial<PortfolioRegistryFile>;
    return {
      portfolios: Array.isArray(parsed.portfolios) ? parsed.portfolios : [],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { portfolios: [] };
    }

    throw error;
  }
}

async function writeRegistry(file: PortfolioRegistryFile) {
  await ensureRegistryDir();
  await writeFile(REGISTRY_URL, `${JSON.stringify(file, null, 2)}\n`, "utf8");
}

export async function listSavedPortfolios(): Promise<SavedPortfolio[]> {
  const file = await readRegistry();
  return [...file.portfolios].sort((left, right) => left.name.localeCompare(right.name));
}

export async function getSavedPortfolio(name: string): Promise<SavedPortfolio | null> {
  const file = await readRegistry();
  const normalized = normalizeName(name);
  return file.portfolios.find((item) => normalizeName(item.name) === normalized) ?? null;
}

export async function savePortfolio(input: {
  name: string;
  wallets: string[];
  note?: string;
}): Promise<SavedPortfolio> {
  const file = await readRegistry();
  const now = new Date().toISOString();
  const normalized = normalizeName(input.name);
  const existing = file.portfolios.findIndex((item) => normalizeName(item.name) === normalized);

  const next: SavedPortfolio = {
    name: input.name.trim(),
    wallets: input.wallets,
    note: input.note?.trim() || undefined,
    createdAt: existing >= 0 ? file.portfolios[existing].createdAt : now,
    updatedAt: now,
  };

  if (existing >= 0) {
    file.portfolios[existing] = next;
  } else {
    file.portfolios.push(next);
  }

  await writeRegistry(file);
  return next;
}

export async function deletePortfolio(name: string): Promise<boolean> {
  const file = await readRegistry();
  const normalized = normalizeName(name);
  const filtered = file.portfolios.filter((item) => normalizeName(item.name) !== normalized);

  if (filtered.length === file.portfolios.length) {
    return false;
  }

  if (filtered.length === 0) {
    await rm(REGISTRY_URL, { force: true });
    return true;
  }

  await writeRegistry({ portfolios: filtered });
  return true;
}
