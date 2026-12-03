// Playwright proof-record opt-in, which only E2E Test keeps, through its
// normal npm command and a direct Playwright config from another working
// directory. Nest target is the E2E group's quick case.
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

for (const entry of [
  "normal npm",
  "direct config from another working directory",
]) {
  test(`${entry} opts in through normal config and attributes nested runs to their outer invocation`, async () => {
    const directory = proofDirectory();
    const recordPath = path.join(directory, "outer-proof.json");
    const selection = [nestedSpec, "--grep", nestedTitle, "--workers=1"];
    const direct = entry !== "normal npm";
    const args = direct
      ? [
          path.join(repoRoot, "node_modules/playwright/cli.js"),
          "test",
          "--config",
          nestedConfig,
          ...selection,
        ]
      : ["run", "--silent", "test:e2e", "--", ...selection];
    const cwd = direct ? directory : repoRoot;
    // The surrounding CI share excludes the target of this independent run.
    // Exercise that inherited condition even when this spec runs locally.
    const splitVariable = "OPEN_DOUGH_E2E_SPLIT";
    const inheritedSplit = process.env[splitVariable];
    const excludingSplit = splitExcluding(nestedTarget, {
      directory: "e2e",
      root: ".",
      job: "e2e",
    });
    let run: ReturnType<typeof startProofCommand>;
    try {
      process.env[splitVariable] = excludingSplit;
      run = startProofCommand(direct ? process.execPath : "npm", args, cwd, {
        OPEN_DOUGH_E2E_PROOF_RECORD: recordPath,
        // On CI this config also writes an HTML report, which empties its
        // folder first. Concurrent nested runs sharing the checkout's
        // folder would remove one another's report mid-write, so each
        // writes its own and the outer run keeps the checkout's.
        PLAYWRIGHT_HTML_OUTPUT_DIR: path.join(directory, "playwright-report"),
      });
    } finally {
      if (inheritedSplit === undefined)
        delete process.env["OPEN_DOUGH_E2E_SPLIT"];
      else process.env[splitVariable] = inheritedSplit;
    }
    expect(await run.result).toMatchObject({
      status: 0,
      stdout: "",
      stderr: "",
    });
    const record = readProof(recordPath);
    expect(record).toMatchObject({
      phase: "completed",
      selectedCount: 1,
      run: {
        cwd: realpathSync(cwd),
        configFile: nestedConfig,
        listing: false,
      },
      terminal: { runnerStatus: "passed", strictStatus: "passed" },
    });
    expect(record.tests[0]).toMatchObject({
      project: "chromium",
      location: { file: nestedTarget },
      attempts: [{ status: "passed" }],
    });
    expect(record.tests[0]?.titlePath.at(-1)).toBe(nestedTitle);
    expect(record.run.outputDirs.every((dir) => !existsSync(dir))).toBe(true);
    // Fixture paths from other nested proof helpers must not replace this
    // runner's selected outer invocation.
    expect(
      record.tests.some((selected) =>
        selected.location.file.endsWith("passing.proof.ts"),
      ),
    ).toBe(false);
    // Each case starts a whole nested npm and Playwright run, which takes
    // 4-5 s on CI; it keeps the 30 s budget it had on Playwright.
  }, 30_000);
}

test("a proof run inherits no browser test group's split, proof record or times", async () => {
  const names = browserTestGroups.flatMap(({ prefix }) => {
    const { split, proofRecord, times } = runnerVariables(prefix);
    return [split, proofRecord, times];
  });
  const inherited = names.map((name) => [name, process.env[name]] as const);
  let run: ReturnType<typeof startProofCommand>;
  try {
    for (const name of names) process.env[name] = "inherited";
    run = startProofCommand(
      process.execPath,
      [
        "-e",
        "process.stdout.write(JSON.stringify(process.argv.slice(1).filter((name) => name in process.env)))",
        ...names,
      ],
      repoRoot,
    );
  } finally {
    for (const [name, value] of inherited)
      if (value === undefined) Reflect.deleteProperty(process.env, name);
      else process.env[name] = value;
  }
  expect(await run.result).toMatchObject({ status: 0, stdout: "[]" });
});
