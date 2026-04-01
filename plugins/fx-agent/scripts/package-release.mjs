import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const pluginConfigPath = path.join(rootDir, ".codex-plugin", "plugin.json");
const releaseDir = path.join(rootDir, "release");

const entriesToCopy = [
  ".codex-plugin",
  ".mcp.json",
  "README.md",
  "QUICKSTART.md",
  "USER_GUIDE.md",
  "BEST_EXAMPLE.md",
  "MVP_RELEASE.md",
  "CHANGELOG.md",
  "PRODUCT.md",
  "DESIGN.md",
  "IMPLEMENTATION_PLAN.md",
  "CLAUDE.md",
  "agents",
  "references",
  "skills",
  "mcp-server/package.json",
  "mcp-server/package-lock.json",
  "mcp-server/tsconfig.json",
  "mcp-server/start.sh",
  "mcp-server/src",
  "mcp-server/scripts",
  "video-demo/README.md",
  "video-demo/package.json",
  "video-demo/package-lock.json",
  "video-demo/tsconfig.json",
  "video-demo/remotion.config.ts",
  "video-demo/src",
  "video-demo/out/fx-agent-launch-teaser.mp4",
  "video-demo/out/fx-agent-mvp-demo.mp4",
];

async function main() {
  const pluginConfig = JSON.parse(await readFile(pluginConfigPath, "utf8"));
  const version = pluginConfig.version;
  const bundleName = `fx-agent-v${version}`;
  const bundleRoot = path.join(releaseDir, bundleName);
  const archivePath = path.join(releaseDir, `${bundleName}.tar.gz`);

  await rm(bundleRoot, { recursive: true, force: true });
  await rm(archivePath, { force: true });
  await mkdir(bundleRoot, { recursive: true });

  for (const relativePath of entriesToCopy) {
    const sourcePath = path.join(rootDir, relativePath);
    const destinationPath = path.join(bundleRoot, relativePath);
    await mkdir(path.dirname(destinationPath), { recursive: true });
    await cp(sourcePath, destinationPath, { recursive: true });
  }

  const manifest = {
    name: pluginConfig.name,
    version,
    createdAt: new Date().toISOString(),
    bundleRoot: bundleName,
    files: entriesToCopy,
  };

  await writeFile(
    path.join(bundleRoot, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  await execFileAsync("tar", ["-czf", archivePath, "-C", releaseDir, bundleName], {
    cwd: rootDir,
  });

  console.log(`Created bundle folder: ${bundleRoot}`);
  console.log(`Created archive: ${archivePath}`);
}

main().catch((error) => {
  console.error("Failed to package FX Agent release.");
  console.error(error);
  process.exitCode = 1;
});
