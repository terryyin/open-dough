import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { e2eGroup } from "../dashboard/test-support/support/browserTestGroups.mjs";
import { prepareFocusedRun } from "../dashboard/test-support/support/runnerConfig.mjs";

// E2E Test (`npm run test:e2e`): only the representative workflows under this
// `e2e/` root, with their own OPEN_DOUGH_E2E_* split, times, proof record and
// deadline, the shards its `e2e` job declares in ../.github/workflows/ci.yml
// and their own run directories under `test-results/` here
// (../dashboard/test-support/support/runnerConfig.mjs). Its setup prepares what the
// workflows' dashboard servers, Git origins and synthetic hosts serve from
// (../dashboard/test-support/support/e2eGlobalSetup.ts). The serial production
// chains queue first as `chromium-deployments` in the same phase, inside
// whichever shard holds them (../dashboard/test-support/support/testFiles.mjs). Its
// listing and times file name specs relative to this directory.
//
// Gherkin features (`<feature>/<workflow>.feature`) bind to the shared step
// library in steps/. Loading this configuration in the main process
// generates their Playwright tests into the git-ignored `.features-gen/`
// before the spec listing reads it; workers reuse what the main process
// generated. bddgen's own load of this file (OPEN_DOUGH_E2E_BDDGEN) only
// declares the features: it neither recurses nor prepares a run, so
// generation takes no repository admission and resolves no setup or reporter.
// Each project gains a `-bdd` copy that runs the generated tests,
// which the base project ignores.
const here = fileURLToPath(new URL(".", import.meta.url));
const generating = process.env["OPEN_DOUGH_E2E_BDDGEN"] !== undefined;
const generated = defineBddConfig({
  features: "**/*.feature",
  steps: "steps/**/*.ts",
  outputDir: ".features-gen",
  featuresRoot: ".",
});
if (!generating && process.env["TEST_WORKER_INDEX"] === undefined) {
  execFileSync(
    process.execPath,
    [bddgen(), "test", "--config", fileURLToPath(import.meta.url)],
    {
      cwd: here,
      env: { ...process.env, OPEN_DOUGH_E2E_BDDGEN: "1" },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
}

// The installed playwright-bdd's own `bddgen` command, run by this Node.
function bddgen() {
  const manifest = createRequire(import.meta.url).resolve(
    "playwright-bdd/package.json",
  );
  const { bin } = JSON.parse(readFileSync(manifest, "utf8")) as {
    bin: { bddgen: string };
  };
  return path.join(path.dirname(manifest), bin.bddgen);
}

export default defineConfig({
  testDir: ".",
  ...(generating ? {} : await runSettings()),
});

// A run's admission, options, projects and setup (generation takes none).
async function runSettings() {
  const run = await prepareFocusedRun(e2eGroup);
  return {
    ...run.options,
    projects: run.projects.flatMap((project) => {
      const browser = { ...project, use: { ...devices["Desktop Chrome"] } };
      return [
        { ...browser, testIgnore: [`${generated}/**`] },
        { ...browser, name: `${project.name}-bdd`, testDir: generated },
      ];
    }),
    globalSetup: "../dashboard/test-support/support/e2eGlobalSetup.ts",
  };
}
