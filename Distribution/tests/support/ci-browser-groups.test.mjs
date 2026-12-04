// Each browser test group is its own CI producer. The dashboard groups run
// directly in ci.yml. Sharded groups give browser-test-group.yml their commands,
// settings, shards and roots. The fragments these producers keep:
// ./ci-proof-declaration.test.mjs; each group's declared shards:
// ./browser-group-shards.test.mjs.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  backendGroup,
  browserTestGroups,
  frontendGroup,
} from "../../../dashboard/test-support/support/browserTestGroups.mjs";
import { finishGroupRun } from "../../../dashboard/test-support/support/groupOutputs.mjs";
import {
  browserWorkflow,
  input,
  jobs,
  locations,
  producers,
  root,
  workflow,
} from "./ci-proof-action-fixtures.mjs";
import { browserGroupConfigs } from "./browserGroupConfigs.mjs";
import { makeMe } from "./makeMe.mjs";

const scripts = JSON.parse(
  readFileSync(new URL("package.json", root), "utf8"),
).scripts;

// ci.yml's browser jobs, each with the npm command it runs: the callers of
// browser-test-group.yml and the standalone jobs whose suite runs a group.
const ciBrowserJobs = [
  ...browserGroupConfigs.map(({ job, inputs }) => ({
    job,
    command: inputs.command,
  })),
  ...[...jobs(workflow)].flatMap(([job, lines]) => {
    const suite =
      /- name: (?:Run the group's browser tests|Run Dashboard Backend Tests)\n(?: {8}.*\n)*? {8}run: exec npm run (\S+)$/m.exec(
        lines.join("\n"),
      );
    return suite ? [{ job, command: suite[1] }] : [];
  }),
];

// Every roster group has its own ci.yml browser job running its command, which
// is a package.json script, and ci.yml runs no browser job outside it.
function assertRosterRunsInCi(roster) {
  const byJob = (groups) =>
    groups
      .map(({ job, command }) => ({ job, command }))
      .sort((a, b) => a.job.localeCompare(b.job));
  assert.deepEqual(byJob(roster), byJob(ciBrowserJobs));
  for (const { command } of roster)
    assert.equal(typeof scripts[command], "string", command);
}

test("the roster's groups are exactly ci.yml's browser jobs and package.json scripts", () => {
  assertRosterRunsInCi(browserTestGroups);
});

test("a roster group without a ci.yml browser job fails the roster check", () => {
  const unscheduled = { ...backendGroup, job: "unscheduled-group" };
  assert.throws(
    () => assertRosterRunsInCi([...browserTestGroups, unscheduled]),
    assert.AssertionError,
  );
});

test("each sharded browser group's job names its own command, settings, root and shards", () => {
  for (const group of browserGroupConfigs) {
    const { inputs, directory, root, shards, prefix } = group;
    // Its job runs the command its runner declares.
    assert.equal(group.command, inputs.command, group.job);
    // Its times file labels specs relative to its Playwright configuration's
    // directory.
    if (group.config)
      assert.match(group.configText, /\n {2}testDir: "\.",\n/, group.config);
    // Job settings agree with the configuration's prefix.
    assert.equal(inputs.settings, prefix, group.job);
    // Its root, holding its outputs and naming its proof entry, is its
    // configuration's root, an Intent location of its own.
    assert.equal(inputs.root, posix.join(directory, root));
    assert.ok(locations.includes(inputs.root), inputs.root);
    assert.deepEqual(
      JSON.parse(inputs.shards),
      Array.from({ length: shards }, (...[, index]) => index + 1),
    );
  }
  for (const name of ["group", "command", "settings", "root"])
    assert.equal(
      new Set(browserGroupConfigs.map(({ inputs }) => inputs[name])).size,
      browserGroupConfigs.length,
      `every group has its own ${name}`,
    );
});

for (const { job, command, prefix, directory, root: specRoot, sharded } of [
  frontendGroup,
  backendGroup,
])
  test(`${job} runs the full group as one job and publishes its proof`, () => {
    const declaration = jobs(workflow).get(job).join("\n");
    const {
      suite,
      proof: [fragments],
    } = producers.find((producer) => producer.job === job);
    assert.equal(sharded, false);
    assert.match(declaration, /^ {4}runs-on: ubuntu-24\.04$/m);
    assert.doesNotMatch(
      declaration,
      /\b(?:strategy|matrix|shards|specs):|_SPLIT/,
    );
    assert.ok(suite.endsWith(`run: exec npm run ${command}`));
    const entry = posix.join(
      posix.relative(fileURLToPath(root), fileURLToPath(directory)),
      specRoot,
    );
    assert.equal(input(fragments, "entries"), entry);
    assert.ok(locations.includes(entry));
    const record = input(suite, `${prefix}_PROOF_RECORD`);
    assert.ok(record, `${job} has a proof record destination`);
    assert.equal(input(fragments, "report"), record);
    assert.equal(input(fragments, "report-format"), "browser-record");
  });

test("the frontend times report records Vitest durations under runner-relative spec labels", (t) => {
  const directory = fileURLToPath(frontendGroup.directory);
  const specLabel = posix.join(frontendGroup.root, "timed.spec.ts");
  const temp = mkdtempSync(join(tmpdir(), "frontend-ci-times-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const times = join(temp, "times.txt");
  const { run } = makeMe.aDashboardProofRecord
    .from(fileURLToPath(root))
    .please();
  const status = finishGroupRun({
    engine: "mounted-chromium",
    run: {
      ...run,
      rootDir: directory,
      outputDirs: [],
      startedAt: new Date().toISOString(),
    },
    times,
    vitestRun: {
      status: 0,
      report: {
        testResults: [
          {
            name: join(directory, specLabel),
            status: "passed",
            message: "",
            assertionResults: [
              {
                ancestorTitles: [],
                fullName: "reads the result",
                title: "reads the result",
                status: "passed",
                duration: 1240,
              },
            ],
          },
        ],
      },
    },
  });
  assert.equal(status, 0);
  const rows = readFileSync(times, "utf8").split("\n");
  assert.ok(rows.includes(`1.2\t${specLabel}`), rows.join("\n"));
});

test("a failed Vitest case's attempt in the group proof record carries its failure messages", (t) => {
  const directory = fileURLToPath(backendGroup.directory);
  const temp = mkdtempSync(join(tmpdir(), "backend-proof-errors-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const destination = join(temp, "proof.json");
  const { run } = makeMe.aDashboardProofRecord
    .from(fileURLToPath(root))
    .please();
  const status = finishGroupRun({
    engine: "node",
    run: { ...run, rootDir: directory, outputDirs: [] },
    destination,
    proofSetting: `${backendGroup.prefix}_PROOF_RECORD`,
    vitestRun: {
      status: 1,
      report: {
        testResults: [
          {
            name: join(directory, backendGroup.root, "failing.spec.ts"),
            status: "failed",
            message: "",
            assertionResults: [
              {
                ancestorTitles: [],
                fullName: "fails",
                title: "fails",
                status: "failed",
                duration: 2,
                failureMessages: ["AssertionError: expected 1 to be 2"],
              },
              {
                ancestorTitles: [],
                fullName: "passes",
                title: "passes",
                status: "passed",
                duration: 1,
              },
            ],
          },
        ],
      },
    },
  });
  assert.equal(status, 1);
  const [failed, passed] = JSON.parse(readFileSync(destination, "utf8")).tests;
  assert.deepEqual(
    failed.attempts.map(({ status, errors }) => ({ status, errors })),
    [{ status: "failed", errors: ["AssertionError: expected 1 to be 2"] }],
  );
  assert.equal("errors" in passed.attempts[0], false);
});

test("the browser test group workflow takes every group-specific value from its caller's inputs", () => {
  // No group's settings prefix, command, root or shard count is
  // declared in the shared workflow, so one group's change reaches no other.
  const declarations = browserWorkflow
    .split("\n")
    .filter((line) => !/^\s*(?:#|description:)/.test(line))
    .join("\n");
  for (const { inputs } of browserGroupConfigs)
    for (const value of [
      inputs.settings,
      inputs.command,
      inputs.root,
      inputs.shards,
    ])
      assert.equal(declarations.includes(value), false, value);
});
