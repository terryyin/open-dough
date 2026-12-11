// A launch's fixed first publication may precede its story's CLI completion.
// Done Intent must read that completion, not the earlier retained increment.
import {
  agentIdentity,
  agentNameOf,
} from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../Distribution/tests/support/repository-checkout-work.mjs";
import { trackStoryResultReads } from "../../dashboard/test-support/support/storyResultRequests.ts";
import {
  storyReviewEndpoint,
  storyReviewSchema,
} from "../../dashboard/src/storyReviewContract.ts";
import {
  completedReviewQuery,
  getReview,
  waitForHistoricalReview,
} from "../../dashboard/test-support/support/completedReviewRequests.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { expandIntentGroup } from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/codexStart.ts";
import {
  browseStoryFiles,
  intentDiff,
} from "../../dashboard/test-support/support/intentStoryPage.ts";
import { publishIntentTrunk } from "../../dashboard/test-support/support/intentStoryWorktree.ts";
import { commitBacklogCompletion } from "../../dashboard/test-support/support/completedStoryPublication.ts";
import { capturedPublicationSchema } from "../../dashboard/test-support/support/launchLanding.ts";
import { selectDoneStoryInIntent } from "../../dashboard/test-support/support/selectDoneStoryInIntent.ts";
import {
  claimedStoryBranchLaunch,
  claimedRecord,
  storyBranchIntegration,
} from "../../dashboard/test-support/support/storyBranchIntegration.ts";
import { shallowPublishedHistory } from "../../dashboard/test-support/support/reviewRepositoryFixture.ts";
import { lines } from "../../dashboard/test-support/support/storyReviewWorktree.ts";

const modified = "Modified dashboard/tests/a.spec.ts";

test.beforeAll(({ queuedCodexOriginReady }) =>
  Promise.resolve(queuedCodexOriginReady),
);

test("a Done story's later completion outranks its execution launch's first captured increment", async ({
  page,
  request,
  dashboard,
  origin,
  codexProtocol,
}) => {
  if (codexProtocol === undefined) throw new Error("No native fixture");
  publishIntentTrunk(origin.project);
  const claimed = await claimedStoryBranchLaunch(dashboard, "codex");
  const { workspace, branch, agent } = claimed.start;
  const claimant = agentNameOf(agent);
  if (claimant === undefined) throw new Error("Missing the story's author");
  const { agent: name, email } = agentIdentity(claimant);
  const at = new Date().toISOString();
  const checkout = { integration: workspace, fixture: origin.machine };
  const { storyTip } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .committing("story", { at, files: { "story.txt": "story.txt\n" } })
      .committing("first-increment", {
        at,
        author: { name, email },
        message: "first test increment before completion",
        files: {
          "dashboard/tests/a.spec.ts": `${lines("a")}earlier captured increment\n`,
        },
      })
      .pushingToStoryBranch("storyTip", { at, branch })
      .please(),
  );
  const story = storyBranchIntegration(origin, claimed, { storyTip });
  const captured = capturedPublicationSchema.parse(await story.integrated())
    .landing.receipt;
  await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .editing("completed", {
        at,
        files: {
          "dashboard/tests/a.spec.ts": `${lines("a")}the final completed execution\n`,
        },
      })
      .please(),
  );
  const completion = commitBacklogCompletion(
    story.workspace,
    "complete after the first captured increment",
  );
  const { tip } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .committing("after-completion", {
        at,
        files: { "after-completion.txt": "after-completion.txt\n" },
      })
      .pushingToStoryBranch("tip", { at, branch: story.branch })
      .please(),
  );
  const later = story.laterTrunkPublication({ tip });
  const published = await later.withoutContext();
  expect(published.ok, published.stderr).toBe(true);
  expect((await claimedRecord(dashboard)).landing?.revision).toBe(
    captured.revision,
  );
  expect(completion).not.toBe(captured.revision);
  const { inventory: locations } = trackStoryResultReads(page);
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: later.tip,
    repository: "terryyin/open-dough",
    follows: true,
  });
  const received = waitForHistoricalReview(page);
  const { intent } = await selectDoneStoryInIntent(page);
  expect(await received).toMatchObject({
    kind: "published",
    completion,
  });
  await browseStoryFiles(intent);
  await expandIntentGroup(intent, "dashboard/tests");
  const original = await intentDiff(intent, modified);
  expect(original).toContain("the final completed execution");
  expect(original).not.toContain("earlier captured increment");
  expect(locations).toContain(completion);
  expect(locations).not.toContain(captured.revision);

  // If published history later becomes unavailable, the still-readable first
  // increment remains a pre-completion run, not the completed story's result.
  shallowPublishedHistory(origin);
  const unavailable = storyReviewSchema.parse(
    await (
      await getReview(request, dashboard, storyReviewEndpoint, {
        ...completedReviewQuery,
        historical: "true",
      })
    ).json(),
  );
  expect(unavailable).toMatchObject({
    kind: "unavailable",
    explanation: expect.stringMatching(/history|claim|completion/i),
  });
  expect(unavailable.selectedRun).toBeUndefined();
});
