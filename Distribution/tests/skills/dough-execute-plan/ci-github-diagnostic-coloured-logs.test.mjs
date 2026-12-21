// The diagnostic CLI reads a failed job's coloured log whichever `gh` runs, and
// asks for a plain one once.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  apiCall,
  completedJob as job,
  instrumentedGithubFixture,
  startFailureDiagnostic,
} from "./ci-github-test-fixtures.mjs";

const failingTest = "FAIL: e2e/login.spec.ts:7";
const colouredLog = `\u001b[31m${failingTest}\u001b[0m`;
const logCall = apiCall("jobs/1000/logs");
const allowingLogCall = logCall.replace(
  "--include",
  "--include --allow-escape-sequences",
);

for (const [scenario, state, logCalls] of [
  [
    "coloured log is read through a gh that refuses escape sequences",
    { log: colouredLog, refusesEscapeSequences: true },
    [logCall, allowingLogCall],
  ],
  [
    "coloured log is read in one call through a gh that prints them",
    { log: colouredLog },
    [logCall],
  ],
  [
    "plain log is read in one call through a gh that refuses escape sequences",
    { log: failingTest, refusesEscapeSequences: true },
    [logCall],
  ],
]) {
  test(`a ${scenario}`, async (t) => {
    const github = instrumentedGithubFixture(t, { jobs: [job(0)], ...state });
    const diagnostic = startFailureDiagnostic(github);
    assert.equal(await diagnostic.exited, 0, diagnostic.stderr());
    const [read] = JSON.parse(diagnostic.stdout()).failedJobs;
    assert.deepEqual(read.log.lines, [failingTest]);
    assert.deepEqual(read.failures, [{ kind: "test", line: failingTest }]);
    assert.deepEqual(
      github.asked().filter((call) => call.endsWith("/logs")),
      logCalls,
    );
  });
}
