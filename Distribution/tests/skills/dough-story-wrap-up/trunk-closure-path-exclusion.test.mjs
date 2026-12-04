// Trunk Mode `finish` for a final closure the published GitHub Actions push
// trigger wholly excludes, through the installed command, a bare remote, a
// real observer and GitHub-shaped provider facts. GitHub starts no run for
// such a push; the observer's inherited evidence answers for the closure from
// the current attempt at the pushed basis that actually ran, while exact
// evidence, unread owned failures and every unproven fact keep the ordinary
// path. Negative cases bound the ordinary wait by stopping the
// observer once completion of the closure began.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { policy } from "../dough-execute-plan/ci-integrated-state-judge-test-fixtures.mjs";
import {
  git,
  waitForFailureEvent,
} from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import {
  answerCurrentParent,
  answerJson,
  assertHeld,
  assertInheritedFromParent,
  assertRetired,
  bookkeeping,
  deliveredParent,
  failed,
  finish,
  finishBeforeDiscoveryGuard,
  finishBounded,
  green,
  main,
  supportedWorkflow,
} from "./trunk-closure-path-exclusion-test-fixtures.mjs";
import {
  branchSha,
  commitFinalClosure,
  recordPushes,
} from "./trunk-closure-test-fixtures.mjs";
for (const [name, declared] of [
  ["with integrated-state completion declared", policy],
  ["without integrated-state completion", undefined],
])
  test(`an excluded bookkeeping-only closure completes on its green parent's current push attempt and retires with one closure push ${name}`, async (t) => {
    const scenario = await deliveredParent(t, { parentRun: green, declared });
    const final = await commitFinalClosure(scenario.fixture, bookkeeping);
    const { env, pushes } = recordPushes(scenario.fixture);

    const finished = await finishBeforeDiscoveryGuard(scenario, final, env);

    await assertRetired(scenario, finished, final);
    assert.equal(finished.result.pushCount, 1);
    assert.equal(pushes().length, 1, "only the closure itself was pushed");
  });

test("finish repeated for the already accepted excluded closure after its observer ended settles it on a replacement observer without a closure or trigger push", async (t) => {
  const scenario = await deliveredParent(t, {
    parentRun: green,
    declared: policy,
  });
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);
  await git(scenario.fixture.execution, "push", "origin", `${final}:${main}`);
  await scenario.fixture.stopObserver(scenario.directory);
  const { env, pushes } = recordPushes(scenario.fixture);

  const finished = await finish(scenario, final, env);

  await assertRetired(scenario, finished, final);
  assert.notEqual(finished.result.observation.directory, scenario.directory);
  assert.equal(finished.result.pushCount, 0);
  assert.deepEqual(pushes(), []);
});

test("a continuation for the already accepted excluded closure settles it without a closure or trigger push", async (t) => {
  const scenario = await deliveredParent(t, { parentRun: green });
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);
  await git(scenario.fixture.execution, "push", "origin", `${final}:${main}`);
  const { env, pushes } = recordPushes(scenario.fixture);

  const finished = await finish(scenario, final, env);

  await assertRetired(scenario, finished, final);
  assert.equal(finished.result.pushCount, 0);
  assert.deepEqual(pushes(), []);
});

test("an earlier planning-only commit pushed with the closure completes on the green pushed basis behind both", async (t) => {
  const scenario = await deliveredParent(t, { parentRun: green });
  const earlier = await commitFinalClosure(
    scenario.fixture,
    ".planning/earlier.md",
  );
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);

  const finished = await finish(scenario, final);

  await assertRetired(scenario, finished, final);
  assert.deepEqual(
    finished.result.completion.effectiveEvidence.exclusion.edges.map(
      ({ sha, parent }) => [sha, parent],
    ),
    [
      [final, earlier],
      [earlier, scenario.parent],
    ],
  );
});

test("a failed current parent completes the closure as that source's failure and retains the worktree and branch", async (t) => {
  const scenario = await deliveredParent(t, { parentRun: failed });
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);

  const finished = await finish(scenario, final);

  await assertHeld(finished, final, scenario);
  const { completion } = finished.result;
  assert.equal(completion.verdict, "failure");
  assertInheritedFromParent(completion.effectiveEvidence, scenario, final);
  // This execution delivered the parent, so the failure is its own to repair.
  assert.equal(completion.effectiveEvidence.inherited.registered, true);
  assert.equal(completion.shutdown.status, "retained");
});

const answerParent = (facts) => (scenario) =>
  answerCurrentParent(scenario, facts);

for (const [name, { delivered = {}, before, file = bookkeeping }] of [
  [
    "a closure changing a path the push trigger runs for",
    { file: "closure.txt" },
  ],
  [
    "an unsupported push trigger policy",
    {
      delivered: {
        workflow: supportedWorkflow.replace("push:", "push: # bookkeeping"),
      },
    },
  ],
  [
    "a pending current parent",
    { delivered: { parentRun: { state: "in_progress" } } },
  ],
  [
    "a stale parent success replaced by a running attempt",
    {
      before: answerParent({
        attempt: 2,
        status: "in_progress",
        conclusion: undefined,
      }),
    },
  ],
  [
    "a parent run of a different workflow",
    { before: answerParent({ workflowId: 7002 }) },
  ],
  [
    "a parent run on a different target",
    { before: answerParent({ headBranch: "rel" }) },
  ],
])
  test(`${name} keeps the closure unresolved and retains the worktree and branch`, async (t) => {
    const scenario = await deliveredParent(t, {
      parentRun: green,
      ...delivered,
    });
    await before?.(scenario);
    const final = await commitFinalClosure(scenario.fixture, file);

    const finished = await finishBounded(scenario, final);

    await assertHeld(finished, final, scenario);
    assert.equal("verdict" in finished.result.completion, false);
  });

test("an exact failed closure attempt wins over its green parent", async (t) => {
  const scenario = await deliveredParent(t, { parentRun: green });
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);
  scenario.github.recordRun(final, failed);

  const finished = await finish(scenario, final);

  await assertHeld(finished, final, scenario);
  assert.equal(finished.result.completion.verdict, "failure");
  assert.equal(finished.result.completion.shutdown.status, "retained");
});

test("an unread owned failure retains resources even when the rerun parent is green", async (t) => {
  const scenario = await deliveredParent(t, { parentRun: failed });
  assert.equal(
    (await waitForFailureEvent(scenario.directory)).sha,
    scenario.parent,
  );
  // The observer inspects the replaced attempt when the rerun appears.
  answerJson(scenario, `runs/${scenario.runId}/attempts/1`, {
    status: "completed",
    conclusion: "failure",
  });
  scenario.github.recordRun(scenario.parent, {
    ...green,
    id: scenario.runId,
    attempt: 2,
  });
  const final = await commitFinalClosure(scenario.fixture, bookkeeping);

  const finished = await finish(scenario, final);

  assert.equal(finished.code, 1);
  assert.equal(finished.result.step, "completion");
  const { completion } = finished.result;
  assert.equal(completion.verdict, "success");
  assertInheritedFromParent(completion.effectiveEvidence, scenario, final, 2);
  assert.deepEqual(completion.shutdown, {
    status: "retained",
    reason: "unread_actionable_failure",
  });
  assert.equal(finished.result.cleanup, "not-performed");
  assert.equal(existsSync(scenario.fixture.execution), true);
  assert.equal(await branchSha(scenario.fixture), final);
});
