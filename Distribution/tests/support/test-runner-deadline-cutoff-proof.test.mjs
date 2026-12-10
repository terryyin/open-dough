import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { summaryProblems } from "../../src/skills/dough-test-optimization/scripts/ci-proof-summary.mjs";
import {
  declaredPart,
  stepInputs,
  summaryStep,
} from "./ci-proof-action-fixtures.mjs";
import { runAttempt } from "./ci-proof-action-replay.mjs";
import { replayCutoffFragments } from "./test-runner-deadline-cutoff-helpers.mjs";
import {
  awaitReady,
  bashHangCheck,
  deadlineRepository,
  expireDeadline,
  futureDeadlineMs,
  nodeHangCheck,
  observeDir,
  pastDeadlineMs,
  processRunning,
  readRunDeadlineReady,
  runDeadlineSuite,
} from "./test-runner-deadline-fixtures.mjs";

const fixtureEntry = "Distribution/tests/runner-deadline-fixture";

test("run cutoff fails when disabled and the real cutoff reports feed CI proof as failed/other", async (t) => {
  const { root, project } = await deadlineRepository(t, {
    files: {
      [`${fixtureEntry}/a.sh`]: bashHangCheck(),
      [`${fixtureEntry}/b.sh`]: bashHangCheck(),
    },
  });
  const disabledObservation = observeDir(t, root, "disabled");
  const disabled = runDeadlineSuite(
    t,
    project,
    disabledObservation,
    {
      CI: "true",
      OPEN_DOUGH_TEST_DIR: fixtureEntry,
      OPEN_DOUGH_TEST_DEADLINE_MS: pastDeadlineMs(),
      OPEN_DOUGH_TEST_DISABLE_RUN_DEADLINE: "1",
      OPEN_DOUGH_TEST_JOBS: "1",
    },
    [`${fixtureEntry}/a.sh`],
  );
  await awaitReady(disabledObservation, disabled);
  writeFileSync(path.join(disabledObservation, "release"), "");
  const disabledResult = await disabled.result;
  assert.equal(disabledResult.code, 0, disabledResult.output);

  const observation = observeDir(t, root, "proof-cutoff");
  const times = path.join(root, "proof-times");
  const outcomes = path.join(root, "proof-outcomes");
  const run = runDeadlineSuite(
    t,
    project,
    observation,
    {
      CI: "true",
      OPEN_DOUGH_TEST_DIR: fixtureEntry,
      OPEN_DOUGH_TEST_DEADLINE_MS: pastDeadlineMs(),
      OPEN_DOUGH_TEST_TIMES: times,
      OPEN_DOUGH_TEST_OUTCOMES: outcomes,
      OPEN_DOUGH_TEST_JOBS: "1",
    },
    [`${fixtureEntry}/a.sh`, `${fixtureEntry}/b.sh`],
  );
  const result = await run.result;
  assert.notEqual(result.code, 0, result.output);
  assert.equal(
    readFileSync(outcomes, "utf8"),
    `unfinished\t${fixtureEntry}/a.sh\nunfinished\t${fixtureEntry}/b.sh\n`,
  );
  assert.equal(readFileSync(times, "utf8").trim(), "");

  const { summary, files } = replayCutoffFragments(
    t,
    readFileSync(outcomes, "utf8"),
    readFileSync(times, "utf8"),
  );
  assert.match(
    summary.stdout,
    /distribution-shell: 0 passed, 0 failed, 2 other test files/,
  );
  assert.deepEqual(
    files.map((file) => [
      file.path,
      file.passed,
      file.failed,
      file.other,
      file.durationMs,
      file.untimed,
    ]),
    [
      [`${fixtureEntry}/a.sh`, 0, 0, 1, undefined, 1],
      [`${fixtureEntry}/b.sh`, 0, 0, 1, undefined, 1],
    ],
  );
});

test("the run cutoff stops a hanging Node file and retains failed and unfinished Node proof", async (t) => {
  const running = `${fixtureEntry}/a-running.test.mjs`;
  const queued = `${fixtureEntry}/b-queued.test.mjs`;
  const { root, project } = await deadlineRepository(t, {
    files: { [running]: nodeHangCheck(), [queued]: nodeHangCheck() },
  });
  const observation = observeDir(t, root, "node-cutoff");
  const readyFile = path.join(root, "run-deadline-ready");
  const proof = runAttempt(t);
  const temp = proof.runner("distribution-node", 1);
  const declared = declaredPart("distribution-node", 1, temp);
  const times = declared.report("OPEN_DOUGH_TEST_TIMES");
  const outcomes = declared.report("OPEN_DOUGH_TEST_OUTCOMES");
  const cases = declared.report("OPEN_DOUGH_TEST_CASE_OUTCOMES");
  const run = runDeadlineSuite(
    t,
    project,
    observation,
    {
      CI: "true",
      OPEN_DOUGH_TEST_DIR: fixtureEntry,
      OPEN_DOUGH_TEST_DEADLINE_MS: futureDeadlineMs(400),
      OPEN_DOUGH_TEST_RUN_DEADLINE_READY: readyFile,
      OPEN_DOUGH_TEST_TIMES: times,
      OPEN_DOUGH_TEST_OUTCOMES: outcomes,
      OPEN_DOUGH_TEST_CASE_OUTCOMES: cases,
      OPEN_DOUGH_TEST_JOBS: "1",
    },
    [running, queued],
  );
  await awaitReady(observation, run);
  const armed = await readRunDeadlineReady(readyFile);
  assert.ok(armed.seconds > 0);
  const pid = Number(readFileSync(path.join(observation, "pid"), "utf8"));
  assert.ok(processRunning(pid));
  expireDeadline(armed.fifo);
  const result = await run.result;
  assert.notEqual(result.code, 0, result.output);
  assert.match(result.output, /RUN DEADLINE: exhausted absolute cutoff/);
  assert.ok(
    result.output.includes(
      `TIMEOUT: ${running} (exhausted run deadline; after `,
    ),
  );
  assert.ok(result.output.includes(`not started: ${queued}`));
  assert.ok(!processRunning(pid));
  assert.equal(
    readFileSync(outcomes, "utf8"),
    `failed\t${running}\nunfinished\t${queued}\n`,
  );
  const [duration, timedFile] = readFileSync(times, "utf8").trim().split("\t");
  assert.match(duration, /^[0-9]+\.[0-9]$/);
  assert.equal(timedFile, running);
  assert.ok(
    !existsSync(cases),
    "incomplete Node case evidence must stay missing",
  );

  const kept = proof.fragments(1, temp, declared.inputs);
  assert.equal(kept.status, 0, kept.stderr);
  const summary = proof.summary(stepInputs(summaryStep).expect);
  assert.equal(summary.status, 0, summary.stderr);
  assert.deepEqual(summaryProblems(summary.written), []);
  const [caseProof, fileProof] = summary.written.entries.find(
    ({ path }) => path === "distribution-node",
  ).evidence;
  assert.equal(caseProof.parts[0].status, "missing");
  assert.equal(fileProof.parts[0].status, "present");
  assert.match(
    summary.stdout,
    /distribution-node: 0 passed, 1 failed, 1 other test files/,
  );
  assert.deepEqual(
    fileProof.files.map((file) => [
      file.path,
      file.passed,
      file.failed,
      file.other,
      file.durationMs !== undefined,
      file.untimed ?? 0,
    ]),
    [
      [running, 0, 1, 0, true, 0],
      [queued, 0, 0, 1, false, 1],
    ],
  );
});
