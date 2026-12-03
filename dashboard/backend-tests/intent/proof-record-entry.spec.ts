// Playwright proof-record opt-in, which only E2E Test keeps, through its
// normal npm command and a direct Playwright config from another working
// directory, under every browser test group's inherited run settings. The
// nested runs list the E2E group's quick case: listing loads the config and
// its reporter as an executed run does, without global setup or a browser.
// What an executed attempt adds to the record is proof-record.spec.ts's.
import { afterAll, expect, test } from "vitest";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { browserTestGroups } from "../../test-support/support/browserTestGroups.mjs";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";
import { runnerVariables } from "../../test-support/support/runnerSettings.mjs";
import {
  proofDirectory,
  readProof,
  removeProofDirectories,
  startProofCommand,
  splitExcluding,
} from "../../test-support/support/proofRecordRun.ts";

afterAll(removeProofDirectories);

const nestedSpec = "runtime/browser-identity.spec.ts";
const nestedTitle =
  "the dashboard's tab, bookmark and touch icons are Open Dough's supplied exports";
const nestedTarget = path.join(repoRoot, "e2e", nestedSpec);
const nestedConfig = path.join(repoRoot, "e2e/playwright.config.ts");
const selection = [nestedSpec, "--grep", nestedTitle, "--list"];

const groupSettings = browserTestGroups.flatMap(({ prefix }) => {
  const { split, proofRecord, times } = runnerVariables(prefix);
  return [split, proofRecord, times];
});

// Every group's split, proof record and times as the surrounding run holds
// them, while `start` runs. The E2E split is a CI share that excludes the
// nested target, so a nested E2E run reading it would select nothing.
function underInheritedRunSettings<T>(start: () => T): T {
  const held = groupSettings.map((name) => [name, process.env[name]] as const);
  try {
    for (const name of groupSettings) process.env[name] = "inherited";
    process.env["OPEN_DOUGH_E2E_SPLIT"] = splitExcluding(nestedTarget, {
      directory: "e2e",
      root: ".",
      job: "e2e",
    });
    return start();
  } finally {
    for (const [name, value] of held)
      if (value === undefined) Reflect.deleteProperty(process.env, name);
      else process.env[name] = value;
  }
}

function startNestedE2e(direct: boolean) {
  const directory = proofDirectory();
  const recordPath = path.join(directory, "outer-proof.json");
  const cwd = direct ? directory : repoRoot;
  const env = {
    OPEN_DOUGH_E2E_PROOF_RECORD: recordPath,
    // On CI this config also writes an HTML report, listing included, into
    // the checkout's report folder, which the outer run keeps for itself.
    PLAYWRIGHT_HTML_OUTPUT_DIR: path.join(directory, "playwright-report"),
  };
  const run = direct
    ? startProofCommand(
        process.execPath,
        [
          path.join(repoRoot, "node_modules/playwright/cli.js"),
          "test",
          "--config",
          nestedConfig,
          ...selection,
        ],
        cwd,
        env,
      )
    : startProofCommand(
        "npm",
        ["run", "--silent", "test:e2e", "--", ...selection],
        cwd,
        env,
      );
  return { run, recordPath, cwd };
}

async function expectAttributedListing(
  nested: ReturnType<typeof startNestedE2e>,
) {
  expect(await nested.run.result).toMatchObject({
    status: 0,
    stdout: "",
    stderr: "",
  });
  const record = readProof(nested.recordPath);
  expect(record).toMatchObject({
    phase: "listed",
    selectedCount: 1,
    run: {
      cwd: realpathSync(nested.cwd),
      configFile: nestedConfig,
      listing: true,
    },
    terminal: { runnerStatus: "passed", strictStatus: "passed" },
  });
  // Only the outer invocation's selection, not another nested proof
  // helper's fixture.
  expect(record.tests).toHaveLength(1);
  expect(record.tests[0]).toMatchObject({
    project: "chromium",
    location: { file: nestedTarget },
  });
  expect(record.tests[0]?.titlePath.at(-1)).toBe(nestedTitle);
  expect(record.run.outputDirs.every((dir) => !existsSync(dir))).toBe(true);
}

test("npm and direct-config E2E runs opt in through their config, record their own invocation and inherit no group's run settings", async () => {
  const [npmEntry, directEntry, leaked] = underInheritedRunSettings(
    () =>
      [
        startNestedE2e(false),
        startNestedE2e(true),
        startProofCommand(
          process.execPath,
          [
            "-e",
            "process.stdout.write(JSON.stringify(process.argv.slice(1).filter((name) => name in process.env)))",
            ...groupSettings,
          ],
          repoRoot,
        ),
      ] as const,
  );
  await expectAttributedListing(npmEntry);
  await expectAttributedListing(directEntry);
  expect(await leaked.result).toMatchObject({ status: 0, stdout: "[]" });
});
