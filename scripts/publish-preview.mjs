import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

/**
 * Publish Preview packages in dependency order. Already-published name@version
 * pairs are skipped so a green main build is idempotent.
 *
 * Does not print credentials. Requires NODE_AUTH_TOKEN or NPM_TOKEN in the
 * environment unless --dry-run.
 */
const ORDER = [
  "@humanmax/contracts",
  "@humanmax/findings",
  "@humanmax/core",
  "@humanmax/runtime-harness",
  "@humanmax/project-generator",
  "@humanmax/cli",
  "create-humanmax-agent",
  "humanmax",
];

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");

function workspaceDir(name) {
  if (name.startsWith("@humanmax/")) {
    return join(root, "packages", name.slice("@humanmax/".length));
  }
  return join(root, "packages", name);
}

function publishedVersion(name, version) {
  const result = spawnSync("npm", ["view", `${name}@${version}`, "version"], {
    encoding: "utf8",
    env: process.env,
  });
  return result.status === 0 && result.stdout.trim() === version;
}

if (!dryRun && !process.env.NODE_AUTH_TOKEN && !process.env.NPM_TOKEN) {
  console.error("Refusing to publish: NODE_AUTH_TOKEN or NPM_TOKEN is not set.");
  process.exit(1);
}

if (process.env.NPM_TOKEN && !process.env.NODE_AUTH_TOKEN) {
  process.env.NODE_AUTH_TOKEN = process.env.NPM_TOKEN;
}

let failed = null;
for (const name of ORDER) {
  const manifest = JSON.parse(readFileSync(join(workspaceDir(name), "package.json"), "utf8"));
  if (manifest.name !== name) {
    throw new Error(`${workspaceDir(name)} package.json name is ${manifest.name}, expected ${name}`);
  }
  const version = manifest.version;
  if (publishedVersion(name, version)) {
    console.log(`skip ${name}@${version} (already on the registry)`);
    continue;
  }
  console.log(`${dryRun ? "would publish" : "publishing"} ${name}@${version}`);
  if (dryRun) {
    continue;
  }
  const result = spawnSync(
    "npm",
    ["publish", "-w", name, "--access", "public"],
    { stdio: "inherit", env: process.env, cwd: root },
  );
  if (result.status !== 0) {
    failed = name;
    break;
  }
}

if (failed) {
  console.error(`publish stopped at ${failed}`);
  process.exit(1);
}
