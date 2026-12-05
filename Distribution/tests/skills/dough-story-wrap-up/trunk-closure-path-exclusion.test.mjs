// Trunk Mode `finish` for a final closure the published GitHub Actions push
// trigger wholly excludes, through the installed command, a bare remote, a
// real observer and GitHub-shaped provider facts. GitHub starts no run for
// such a push; the selected workflow's current successful push attempt for
// the closure's direct parent completes it with its own provenance, and
// finish retires. Which closures qualify is proven in
// `trunk-closure-path-exclusion-evidence.test.mjs`.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { git } from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import {
  bookkeeping,
  deliveredParent,
  finish,
  main,
} from "./trunk-closure-path-exclusion-test-fixtures.mjs";
import {
  branchSha,
  commitFinalClosure,
  recordPushes,
} from "./trunk-closure-test-fixtures.mjs";

async function assertRetired(scenario, { result, code, stderr }, final) {
  assert.equal(code, 0, stderr);
  assert.equal(result.step, "done");
  assert.equal(result.acceptedSha, final);
  const { completion } = result;
  assert.equal(completion.verdict, "success");
  assert.equal(completion.shutdown.status, "confirmed");
  const evidence = completion.effectiveEvidence;
  assert.equal(evidence.source, "excluded_closure_parent");
  assert.equal(evidence.accepted.sha, final);
  assert.deepEqual(
    [evidence.parent.sha, evidence.parent.runId, evidence.parent.attempt],
    [scenario.parent, scenario.runId, 1],
  );
  assert.deepEqual(evidence.exclusion.paths, [bookkeeping]);
  // The closure's own exact coverage stays truthful: no attempt, no verdict.
  assert.equal(evidence.exact.sha, final);
  assert.equal(evidence.exact.state, "undiscovered");
  assert.equal(evidence.exact.runId, undefined);
  assert.equal(
    scenario.github.observedRuns().some((run) => run.headSha === final),
    false,
  );
  // The ordinary session record may follow the closure on the target.
  await git(
    scenario.fixture.origin,
    "merge-base",
    "--is-ancestor",
    final,
    main,
  );
  assert.equal(existsSync(scenario.fixture.execution), false);
  assert.equal(await branchSha(scenario.fixture), "");
}

test("an excluded bookkeeping-only closure completes on its green parent's current push attempt and retires with one closure push", async (t) => {
  const scenario = await deliveredParent(t);
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);
  const { env, pushes } = recordPushes(scenario.fixture);

  const finished = await finish(scenario, final, env);

  await assertRetired(scenario, finished, final);
  assert.equal(finished.result.pushCount, 1);
  assert.equal(pushes().length, 1, "only the closure itself was pushed");
});
