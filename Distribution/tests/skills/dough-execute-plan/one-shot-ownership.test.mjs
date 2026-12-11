// One-shot work's ownership checks on revisions of a real local repository
// where story B is queued Ready with its unfinished sibling B2. The start
// (`requireOneShotStart`) refuses a Take, a preparation profile or a recorded
// not-ready reason, while queued Ready and unlisted work start. Managed
// delivery's guard (`queuedOwnershipGuard`) stops publication on a fetched tip
// where another holder took B or B left the Backlog list other than through
// the candidate; the queued races journeys drive that guard through delivery.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedOwnershipGuard,
  requireOneShotStart,
} from "../../../src/skills/dough-execute-plan/scripts/one-shot-ownership.mjs";
import { backlogPath } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import { agentIdentity } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import {
  queuedRepositoryWithSiblingB2,
  storyB2,
} from "../../support/one-shot-queued-repository.mjs";
import { direction } from "../../support/product-backlog-fixture.mjs";
import {
  readyStoryState,
  storyA,
  storyB,
  takeRevision,
} from "../../support/queued-repository.mjs";
import {
  integrationDeveloper,
  materializeLocalCheckout,
} from "../../support/repository-fixture.mjs";

const reason = "needs a product decision";
// The agent a "Yui" profile names.
const preparer = agentIdentity("Yui").agent;
const withoutB = { direction, queued: [storyA, storyB2] };

// The queued trunk and, over it, B taken by Yui, B held by Yui's preparation,
// B2 recorded not-ready, B left the Backlog list, and B's own result.
async function holdings(t) {
  return materializeLocalCheckout(
    t,
    queuedRepositoryWithSiblingB2()
      .withRevision("taken", {
        parents: ["queued"],
        ...takeRevision({
          story: storyB,
          queued: [storyA, storyB2],
          agent: "Yui",
          committer: integrationDeveloper,
        }),
      })
      .withRevision("preparing", {
        parents: ["queued"],
        agentProfiles: [
          makeMe.anAgentProfile
            .preparing({ name: "Yui", identity: storyB.identity })
            .please(),
        ],
      })
      .withRevision("not ready", {
        parents: ["queued"],
        storyStates: [
          readyStoryState(storyB),
          {
            ...readyStoryState(storyB2),
            assessment: "not-ready",
            reasons: [reason],
          },
        ],
      })
      .withRevision("left", { parents: ["queued"], backlog: withoutB })
      .withRevision("result", {
        parents: ["queued"],
        backlog: withoutB,
        files: { "feature.txt": "B's result\n" },
      })
      .please(),
  );
}

// A one-shot start of `identity` on trunk at `revision`.
async function startOn(t) {
  const { integration, revisions } = await holdings(t);
  return (revision, identity) =>
    requireOneShotStart(
      integration,
      revisions[revision],
      identity,
      backlogPath,
    );
}

// The guard's verdict for B's `candidate` on the fetched target `tip`.
async function guardOnTips(t) {
  const { integration, revisions } = await holdings(t);
  const guard = queuedOwnershipGuard({
    workspace: integration,
    identity: storyB.identity,
  });
  return (candidate, tip) =>
    guard({ candidate: revisions[candidate], remoteTip: revisions[tip] });
}

test("Taken work is refused as one-shot work and continues under its claim", async (t) => {
  const start = await startOn(t);
  await assert.rejects(
    start("taken", storyB.identity),
    /already Taken on fetched trunk; continue it under its existing claim/,
  );
});

test("work a preparation profile holds is refused as one-shot work", async (t) => {
  const start = await startOn(t);
  await assert.rejects(
    start("preparing", storyB.identity),
    /held on fetched trunk by .* for preparation; it is not one-shot work/,
  );
});

test("queued work whose recorded preparation is not-ready is refused with its reason", async (t) => {
  const start = await startOn(t);
  await assert.rejects(
    start("not ready", storyB2.identity),
    new RegExp(`recorded preparation is not-ready: ${reason}`),
  );
});

test("queued Ready work and an identity no list holds start as one-shot work", async (t) => {
  const start = await startOn(t);
  await start("queued", storyB.identity);
  await start("queued", "SEED-Z#unlisted");
});

for (const [tip, holder, error] of [
  ["taken", { list: "Taken" }, /already Taken on fetched trunk/],
  [
    "preparing",
    { agent: preparer, activity: "preparation" },
    new RegExp(`held on fetched trunk by ${preparer} for preparation`),
  ],
]) {
  test(`delivery stops on a fetched tip where B is ${tip} by another owner`, async (t) => {
    const guard = await guardOnTips(t);
    const stop = await guard("result", tip);
    assert.equal(stop.status, "ownership-changed");
    assert.deepEqual(stop.fields.ownership, {
      identity: storyB.identity,
      ...holder,
    });
    assert.match(stop.fields.error, error);
  });
}

test("delivery stops on a fetched tip where B left the Backlog list without its candidate", async (t) => {
  const guard = await guardOnTips(t);
  const stop = await guard("result", "left");
  assert.equal(stop.status, "ownership-changed");
  assert.match(stop.fields.error, /no longer in the Backlog list/);
});

test("delivery proceeds while B is queued unheld or its own candidate removed it", async (t) => {
  const guard = await guardOnTips(t);
  assert.equal(await guard("result", "queued"), undefined);
  assert.equal(await guard("result", "result"), undefined);
});
