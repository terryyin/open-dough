// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  judgeRecovery,
  recoveryRerun,
} from "../../src/native-comparison-basis-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

test("a recovery having no recorded input hashes cannot identify a basis", () => {
  const observation = makeMe.aNativeComparisonRecoveryObservation.please();
  const verdict = judgeRecovery({ ...observation, recordedInputs: "0" });
  assert.deepEqual(verdict, {
    status: "fail",
    reason: "the record names no input hashes, so no basis can be identified",
  });
});

test("a recovery without a matching commit cannot recover the basis", () => {
  const observation = makeMe.aNativeComparisonRecoveryObservation.please();
  const verdict = judgeRecovery({
    ...observation,
    basis: "none",
    basisRevision: "none",
    searched: "6 commits",
  });
  assert.deepEqual(verdict, {
    status: "fail",
    reason:
      "no commit of this repository holds the recorded inputs (6 commits searched): the basis is not recoverable from Git",
  });
});

test("an edited record no longer reports the original observation", () => {
  const observation = makeMe.aNativeComparisonRecoveryObservation.please();
  const history = `edited since ${"0".repeat(40)} (2 versions)`;
  const verdict = judgeRecovery({ ...observation, history });
  assert.deepEqual(verdict, {
    status: "fail",
    reason: `the record changed after it was added (${history}): it no longer reports the observation made on its basis`,
  });
});

test("an untracked record of exact committed inputs recovers its basis", () => {
  const observation = makeMe.aNativeComparisonRecoveryObservation.please();
  assert.deepEqual(judgeRecovery({ ...observation, history: "untracked" }), {
    status: "pass",
    reason: `the recorded inputs are byte-identical at ${observation.basis}`,
  });
});

test("missing frozen payload takes precedence over host drift", () => {
  const observation = makeMe.aNativeComparisonRecoveryObservation.please();
  const payload = "d".repeat(40);
  const current = {
    ...observation,
    payloads: [
      {
        arm: /** @type {const} */ ("candidate"),
        kind: /** @type {const} */ ("payload"),
        value: `${payload} missing`,
      },
    ],
    currentHost: "codex-cli 9.9.9",
  };
  const rerun = recoveryRerun(current);
  assert.equal(judgeRecovery(current).status, "pass");
  assert.equal(rerun.availability, "unavailable");
  assert.deepEqual(rerun.limits, [
    `the candidate payload ${payload} is not in the payload repository`,
    `the host is now codex-cli 9.9.9; the arms ran ${observation.recordedHost}`,
  ]);
  assert.match(rerun.summary, /^unavailable; from case basis /);
});

test("a moved label warns to name the frozen commit and host drift changes rerun availability", () => {
  const observation = makeMe.aNativeComparisonRecoveryObservation.please();
  const current = {
    ...observation,
    payloads: [
      {
        arm: /** @type {const} */ ("baseline"),
        kind: /** @type {const} */ ("requested"),
        value: `v-fixture now names ${"d".repeat(40)}`,
      },
    ],
    currentHost: "codex-cli 9.9.9",
  };
  const rerun = recoveryRerun(current);
  assert.equal(judgeRecovery(current).status, "pass");
  assert.equal(rerun.availability, "not as recorded");
  assert.deepEqual(rerun.limits, [
    "v-fixture no longer names the frozen commit; a rerun must name the commit",
    `the host is now codex-cli 9.9.9; the arms ran ${observation.recordedHost}`,
  ]);
  assert.equal(
    rerun.summary,
    `not as recorded; from case basis ${observation.basis}, not the case as later refreshed; recovery never rematerializes the project basis or its services (${observation.projectBasis})`,
  );
});

test("a missing Codex makes rerun unavailable, not recovery", () => {
  const current = {
    ...makeMe.aNativeComparisonRecoveryObservation.please(),
    currentHost: "unavailable",
  };
  assert.equal(judgeRecovery(current).status, "pass");
  const rerun = recoveryRerun(current);
  assert.equal(rerun.availability, "unavailable");
  assert.deepEqual(rerun.limits, [
    `no codex is on PATH; the arms ran ${current.recordedHost}`,
  ]);
});
