// A real completed Story Branch execution whose first captured publication is
// its completion. Callers keep their implementation/later/local facts visible.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../../Distribution/tests/support/repository-checkout-work.mjs";
import type { CheckoutWork } from "../../../Distribution/tests/support/repositoryCheckoutWorkTestData.mjs";
import type { DashboardServer } from "./dashboardServer.ts";
import type { FakeCodex } from "./fakeCodex.ts";
import { publishIntentTrunk } from "./intentStoryWorktree.ts";
import { expect } from "./pageTest.ts";
import { commitBacklogCompletion } from "./completedStoryPublication.ts";
import { capturedPublicationSchema } from "./launchLanding.ts";
import type { StartOrigin } from "./startOrigin.ts";
import {
  claimedStoryBranchLaunch,
  storyBranchIntegration,
} from "./storyBranchIntegration.ts";
import { git } from "./storyReviewWorktree.ts";

export async function retainedIntentLanding(
  dashboard: DashboardServer,
  origin: StartOrigin,
  native: FakeCodex,
  implementation: CheckoutWork,
) {
  publishIntentTrunk(origin.project);
  Object.assign(native, { threadId: "story-branch-execution" });
  const claimed = await claimedStoryBranchLaunch(dashboard, "codex");
  const { workspace, branch } = claimed.start;
  const checkout = { integration: workspace, fixture: origin.machine };
  const at = new Date().toISOString();
  await performCheckoutWork(checkout, [
    ...makeMe.aCheckoutWork
      .committing("story", { at, files: { "story.txt": "story.txt\n" } })
      .please(),
    ...implementation,
  ]);
  commitBacklogCompletion(workspace, "complete the captured test execution");
  const { storyTip } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .pushingToStoryBranch("storyTip", { at, branch })
      .please(),
  );
  const story = storyBranchIntegration(origin, claimed, { storyTip });
  const captured = capturedPublicationSchema.parse(await story.integrated())
    .landing.receipt;
  expect(captured.base).toBe(story.trunkTip);
  expect(captured.revision).toBe(git(origin.origin, "rev-parse", "main"));
  return { story, accepted: captured.revision };
}
