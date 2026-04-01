const args = process.argv.slice(2);

function readFlag(name) {
  const index = args.indexOf(name);
  if (index === -1) {
    return null;
  }

  return args[index + 1] ?? null;
}

function printUsage() {
  console.log(`Usage:
  npm run portfolio -- list
  npm run portfolio -- save --name my-book --wallets 0xAAA,0xBBB [--note "optional note"]
  npm run portfolio -- delete --name my-book`);
}

const command = args[0] ?? null;

if (!command) {
  printUsage();
  process.exit(1);
}

const {
  deletePortfolio,
  listSavedPortfolios,
  savePortfolio,
} = await import("../dist/storage/portfolio-registry.js");

if (command === "list") {
  const portfolios = await listSavedPortfolios();
  if (portfolios.length === 0) {
    console.log("No saved portfolios yet.");
    process.exit(0);
  }

  console.log("Saved portfolios:\n");
  for (const portfolio of portfolios) {
    console.log(
      `- ${portfolio.name}: ${portfolio.wallets.length} wallet${portfolio.wallets.length === 1 ? "" : "s"}${portfolio.note ? ` — ${portfolio.note}` : ""}`,
    );
  }
  process.exit(0);
}

if (command === "save") {
  const name = readFlag("--name");
  const walletsFlag = readFlag("--wallets");
  const note = readFlag("--note") ?? undefined;

  if (!name || !walletsFlag) {
    printUsage();
    process.exit(1);
  }

  const wallets = walletsFlag
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const saved = await savePortfolio({ name, wallets, note });
  console.log(`Saved portfolio ${saved.name} with ${saved.wallets.length} wallet${saved.wallets.length === 1 ? "" : "s"}.`);
  process.exit(0);
}

if (command === "delete") {
  const name = readFlag("--name");
  if (!name) {
    printUsage();
    process.exit(1);
  }

  const deleted = await deletePortfolio(name);
  console.log(deleted ? `Deleted ${name}.` : `${name} was not found.`);
  process.exit(0);
}

printUsage();
process.exit(1);
