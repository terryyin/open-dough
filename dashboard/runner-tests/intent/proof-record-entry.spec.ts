// Playwright proof-record opt-in, which only E2E Test keeps, through its
// normal npm command and a direct Playwright config from another working
// directory, under every browser test group's inherited run settings. The
// nested runs list no spec: they load the config and its reporter as an
// executed run does, without a spec's imports (about 900 files a cold CI
// cache transpiles), global setup or a browser. What selection and executed
// attempts add to the record is proof-record*.spec.ts's.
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
} from "../../test-support/support/proofRecordRun.ts";

afterAll(removeProofDirectories);

const nestedConfig = path.join(repoRoot, "e2e/playwright.config.ts");
const selection = ["selects-no-spec", "--list", "--pass-with-no-tests"];

const groupSettings = browserTestGroups.flatMap(({ prefix }) => {
  const { split, proofRecord, times } = runnerVariables(prefix);
  return [split, proofRecord, times];
});

// Every group's split, proof record and times held by the surrounding run
// while `start` runs. A nested E2E config reading the inherited split would
// refuse it.
function underInheritedRunSettings<T>(start: () => T): T {
  const held = groupSettings.map((name) => [name, process.env[name]] as const);
  try {
    for (const name of groupSettings) process.env[name] = "inherited";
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
    selectedCount: 0,
    tests: [],
    run: {
      cwd: realpathSync(nested.cwd),
      configFile: nestedConfig,
      listing: true,
    },
    terminal: { runnerStatus: "passed", strictStatus: "passed" },
  });
  expect(record.run.outputDirs.every((dir) => !existsSync(dir))).toBe(true);
}

test("npm and direct-config E2E runs opt in through their config, record their own invocation and inherit no group's run settings", async () => {
  // Both listings generate the same checkout's feature files before listing.
  await expectAttributedListing(
    underInheritedRunSettings(() => startNestedE2e(false)),
  );
  await expectAttributedListing(
    underInheritedRunSettings(() => startNestedE2e(true)),
  );
  const leaked = underInheritedRunSettings(() =>
    startProofCommand(
      process.execPath,
      [
        "-e",
        "process.stdout.write(JSON.stringify(process.argv.slice(1).filter((name) => name in process.env)))",
        ...groupSettings,
      ],
      repoRoot,
    ),
  );
  expect(await leaked.result).toMatchObject({ status: 0, stdout: "[]" });
}, 20_000);
