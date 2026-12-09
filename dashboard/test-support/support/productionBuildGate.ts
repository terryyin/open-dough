// Published with main: record each build's process and checkout, and allow
// the test to gate the real build before it starts or after Vite succeeds.
import { readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PathChanges } from "./publishedMainFixture.ts";
import type { ProductionWatcher } from "./productionWatcher.ts";
import { waitForWatcherFile } from "./watcherEvents.ts";

const completedBuildFile = "completed-build";
const completedBuildHold = "hold-completed-build";

// The gate script, published as build-gate.mjs.
const buildGate = readFileSync(
  new URL("../fixtures/production-build-gate.mjs", import.meta.url),
  "utf8",
);

// The development package with its dashboard build behind the gate.
export async function buildGateChanges(
  development: string,
  home: string,
): Promise<PathChanges> {
  // Existing inodes let observers watch the actual files on macOS instead
  // of waiting for a directory's delayed FSEvents stream to start.
  await Promise.all([
    writeFile(path.join(home, "builds.log"), ""),
    writeFile(path.join(home, completedBuildFile), ""),
  ]);
  const packageJson = JSON.parse(
    await readFile(path.join(development, "package.json"), "utf8"),
  ) as { scripts: Record<string, string> };
  packageJson.scripts["build:dashboard"] =
    `node build-gate.mjs && ${packageJson.scripts["build:dashboard"]} && if [ -e "$HOME/${completedBuildHold}" ]; then node build-gate.mjs completed; fi`;
  return {
    "package.json": `${JSON.stringify(packageJson, null, 2)}\n`,
    "build-gate.mjs": buildGate,
  };
}

// The development package for a commit whose build is held and never
// released: its scripts, so the build still arrives at the gate, without
// dependencies and beside a lock of the root package alone, so the
// deployment's real npm ci has nothing to install.
export async function packageFreeChanges(
  development: string,
): Promise<PathChanges> {
  const packageJson = Object.fromEntries(
    Object.entries(
      JSON.parse(
        await readFile(path.join(development, "package.json"), "utf8"),
      ) as Record<string, unknown>,
    ).filter(([field]) => !/dependencies$/i.test(field)),
  );
  const { name } = packageJson;
  const lock = { name, lockfileVersion: 3, packages: { "": { name } } };
  return {
    "package.json": `${JSON.stringify(packageJson, null, 2)}\n`,
    "package-lock.json": `${JSON.stringify(lock, null, 2)}\n`,
  };
}

export function holdBuildPath(home: string, ordinal: number) {
  return path.join(home, `hold-build-${ordinal}`);
}

export function holdCompletedBuildPath(home: string) {
  return path.join(home, completedBuildHold);
}

export function waitForCompletedBuild(
  watcher: ProductionWatcher,
  home: string,
) {
  const file = path.join(home, completedBuildFile);
  return waitForWatcherFile(watcher, file, () => {
    try {
      return readFileSync(file, "utf8") || undefined;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return undefined;
    }
  });
}

// Builds started so far, in order, with their process and checkout names.
function buildsFrom(text: string) {
  return text
    .split("\n")
    .slice(0, -1)
    .map((line) => {
      const [pid, checkout] = line.split(" ");
      return { pid: Number(pid), checkout: checkout ?? "" };
    });
}

export async function recordedBuilds(home: string) {
  return buildsFrom(
    await readFile(path.join(home, "builds.log"), "utf8").catch(() => ""),
  );
}

export function waitForBuild(
  watcher: ProductionWatcher,
  home: string,
  ordinal: number,
) {
  const file = path.join(home, "builds.log");
  return waitForWatcherFile(watcher, file, () => {
    try {
      return buildsFrom(readFileSync(file, "utf8"))[ordinal - 1];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return undefined;
    }
  });
}

// The commit prefix naming each recorded build's checkout, in build order.
export async function builtCommitPrefixes(home: string) {
  return (await recordedBuilds(home)).map((build) =>
    build.checkout.slice(0, 12),
  );
}
