// Continuing Taken work under its publisher's own claim reads published
// preparation like a new start: an investigation, a plan without a ready
// assessment, or a Taken entry not linking the plan its preparation declares
// is no authority to implement. The continued journey from admission is
// proved in workspace-publication-admission-continuation.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { direction } from "../../support/product-backlog-fixture.mjs";
import {
  queuedReadyRepository,
  storyA,
  storyB,
  storyPlanPath,
  takeRevision,
} from "../../support/queued-repository.mjs";
import {
  integrationDeveloper,
  materializeLocalCheckout,
} from "../../support/repository-fixture.mjs";
import { readPublishedExecutionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-source.mjs";

const publisherId = "publisher-trunk";
const claimA = takeRevision({
  story: storyA,
  queued: [storyB],
  agent: "Yui",
  committer: integrationDeveloper,
  publisher: publisherId,
});
const preparedA = (preparation) => ({
  storyStates: [
    { identity: storyA.identity, href: storyA.href, ...preparation },
  ],
});

// Each row publishes `claim` (story A's claim by this publisher) and then
// `changed` facts before the claim's publisher continues story A.
for (const { name, claim = claimA, changed = {}, refusal } of [
  {
    name: "an investigation",
    changed: preparedA(
      makeMe.aStoryPreparation
        .with({ refinement: "refined", approach: "unselected" })
        .please(),
    ),
    refusal: /approach is unselected/,
  },
  {
    name: "a plan without a ready assessment",
    changed: preparedA(
      makeMe.aStoryPreparation
        .plannedIn(`../${storyPlanPath(storyA)}`)
        .please(),
    ),
    refusal: /published preparation is absent/,
  },
  {
    name: "a Taken entry not linking its declared plan",
    claim: {
      ...claimA,
      backlog: { direction, taken: [storyA], queued: [storyB] },
    },
    refusal: /does not link the plan .* record the planned approach again/s,
  },
])
  test(`continuing ${name} is refused`, async (t) => {
    const trunk = await materializeLocalCheckout(
      t,
      queuedReadyRepository()
        .withRevision("taken", claim)
        .withRevision("changed", changed)
        .please(),
    );
    await assert.rejects(
      readPublishedExecutionSource(
        {
          repository: trunk.integration,
          identity: storyA.identity,
          publisherId,
        },
        "HEAD",
      ),
      { message: refusal },
    );
  });
