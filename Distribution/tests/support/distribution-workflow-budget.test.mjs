// The CI callers supply their run budgets to the actual deadline step.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  distributionGroups,
  distributionWorkflow,
  evaluated,
  input,
  jobs,
  steps,
} from "./ci-proof-action-fixtures.mjs";

const declaration = jobs(distributionWorkflow).get("tests");
const deadline = steps(declaration).find((step) =>
  /name: .*test-run .* deadlines\n/.test(step),
);

for (const [job, runSeconds, jobMinutes] of [
  ["distribution-shell", 320, 6],
  ["distribution-node", 320, 6],
]) {
  test(`${job} starts the setup and test-run deadlines at the same epoch, within its job limit`, (t) => {
    const { inputs } = distributionGroups.find((group) => group.job === job);
    const directory = mkdtempSync(join(tmpdir(), "distribution-deadlines-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));

    // A fixed clock is the starting precondition; run the workflow's literal
    // Bash block, with its declared environment, not a copied calculation.
    const started = 1_700_000_000;
    const shell = deadline
      .split("\n        run: |\n")[1]
      .split("\n")
      .filter((line) => /^ {10}\S/.test(line))
      .map((line) => line.slice(10))
      .join("\n");
    const envFile = join(directory, "github-env");
    const result = spawnSync(
      "bash",
      ["-eo", "pipefail", "-c", `date() { echo ${started}; }\n${shell}`],
      {
        env: {
          ...process.env,
          GITHUB_ENV: envFile,
          RUN_SECONDS: evaluated(input(deadline, "RUN_SECONDS"), { inputs }),
        },
        encoding: "utf8",
      },
    );
    assert.equal(result.status, 0, result.stderr);
    const epochs = Object.fromEntries(
      readFileSync(envFile, "utf8")
        .trim()
        .split("\n")
        .map((line) => {
          const [key, value] = line.split("=");
          return [key, Number(value)];
        }),
    );
    assert.deepEqual(epochs, {
      OPEN_DOUGH_SETUP_DEADLINE_MS: (started + 180) * 1000,
      OPEN_DOUGH_TEST_DEADLINE_MS: (started + runSeconds) * 1000,
    });

    const name = evaluated(deadline.split("\n")[0], { inputs });
    assert.match(
      name,
      new RegExp(
        `prerequisite acquisition \\(180 seconds\\) and test-run \\(${runSeconds} seconds\\) deadlines$`,
      ),
    );
    const timeout = Number(
      evaluated(
        /^ {4}timeout-minutes: (.+)$/m.exec(declaration.join("\n"))[1],
        { inputs },
      ),
    );
    assert.equal(timeout, jobMinutes);
    assert.ok(timeout * 60 - runSeconds >= 40, "time to retain reports");
  });
}
