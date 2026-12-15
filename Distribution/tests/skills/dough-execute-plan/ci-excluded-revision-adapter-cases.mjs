// A project observed through its command adapter declares the published
// workflow whose push `paths-ignore` its CI applies (`ciPushExclusion`). A
// records-only tip D then takes implementation revision A's adapter attempt
// on the target, naming the declared check and context, while D keeps its own
// exact gap.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  customPolicy,
  customProvider,
} from "./ci-integrated-state-custom-test-fixtures.mjs";
import {
  createExcludedRevisionJourney,
  workflowPath,
} from "./ci-excluded-revision-test-fixtures.mjs";

const pushExclusion = { workflow: workflowPath, ...customPolicy };

async function adapterJourney(t) {
  return createExcludedRevisionJourney(t, {
    provider: customProvider({ pushExclusion }),
  });
}

// D's receipt answers from A's adapter attempt while D stays undiscovered.
function assertInheritedFromA(receipt, { a, d }, attempt) {
  const evidence = receipt.effectiveEvidence;
  assert.equal(receipt.requestedSha, d);
  assert.equal(evidence.source, "inherited");
  assert.deepEqual(
    [
      evidence.inherited.sha,
      evidence.inherited.runId,
      evidence.inherited.attempt,
    ],
    [a, attempt.runId, attempt.attemptId],
  );
  assert.equal(evidence.requested.sha, d);
  assert.equal(evidence.requested.state, "undiscovered");
}

test("completing records-only D settles as failure from A's failed adapter attempt under the declared push exclusion", async (t) => {
  const journey = await adapterJourney(t);
  const a = await journey.publishWorkflow();
  const attempt = await journey.validate(a, { failed: true });
  const d = await journey.publishPlanning("d");
  const directory = await journey.observe(d);
  journey.claim(directory);

  const receipt = await journey.completeRevision(directory, d);

  assert.equal(receipt.verdict, "failure");
  assertInheritedFromA(receipt, { a, d }, attempt);
});

test("records-only D follows A's pending adapter attempt and succeeds once it does under the declared push exclusion", async (t) => {
  const journey = await adapterJourney(t);
  const a = await journey.publishWorkflow();
  const running = await journey.holdPending(a);
  const d = await journey.publishPlanning("d");
  const directory = await journey.observe(d);
  await journey.inheritedOutcome(directory, d, "pending", "try:alpha");

  const attempt = await running.release();
  const receipt = await journey.awaitRevision(directory, d);

  assert.equal(receipt.verdict, "success");
  assertInheritedFromA(receipt, { a, d }, attempt);
});
