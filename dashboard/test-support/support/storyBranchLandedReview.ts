// The story a landed Story Branch review reads: an earlier one-shot
// refinement, then a claimed execution (./storyBranchIntegration.ts) whose
// branch merges trunk while it runs and changes a file trunk also changes, and
// the pair its installed trunk integration delivers.
import { z } from "zod";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../../Distribution/tests/support/repository-checkout-work.mjs";
import type { DashboardServer } from "./dashboardServer.ts";
import type { FakeCodex } from "./fakeCodex.ts";
import { commitBacklogCompletion } from "./completedStoryPublication.ts";
import { git } from "./launchLanding.ts";
import { capturedChoice } from "./oneShotReviewChoices.ts";
import { expect } from "./pageTest.ts";
import type { StartOrigin } from "./startOrigin.ts";
import {
  claimedStoryBranchLaunch,
  claimedRecord,
  storyBranchIntegration,
} from "./storyBranchIntegration.ts";

const sharedLines = [...Array(9).keys()].map((index) => `line ${index + 1}`);

// The story's earlier one-shot refinement lands and retires. During the next
// execution the story branch merges trunk's line 5, then changes line 1 and
// closes the backlog. A later trunk tip adds its own change at line 9.
async function storyBranchExecutionAfterRefinement(
  dashboard: DashboardServer,
  origin: StartOrigin,
  native: FakeCodex,
) {
  const at = new Date().toISOString();
  const project = {
    integration: origin.project,
    fixture: origin.machine,
    origin: origin.origin,
  };
  await performCheckoutWork(
    project,
    makeMe.aCheckoutWork
      .committing("shared", {
        at,
        files: { "shared.txt": `${sharedLines.join("\n")}\n` },
      })
      .pushingToTrunk("published", { at })
      .please(),
  );
  const refinement = await capturedChoice(dashboard, origin, native, "refined");
  git(origin.project, "pull", "--quiet", "--ff-only", "origin", "main");

  Object.assign(native, { threadId: "story-branch-execution" });
  const claimed = await claimedStoryBranchLaunch(dashboard, "codex");
  const { workspace, branch } = claimed.start;
  const checkout = { ...project, integration: workspace };
  await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .committing("story", { at, files: { "story.txt": "story.txt\n" } })
      .please(),
  );
  const earlierLines = [...sharedLines];
  earlierLines[4] = "trunk's earlier line";
  const { earlierTrunk } = await performCheckoutWork(
    project,
    makeMe.aCheckoutWork
      .publishingTrunkWork("earlierTrunk", {
        at,
        files: {
          "merged-trunk-only.txt": "merged-trunk-only.txt\n",
          "shared.txt": `${earlierLines.join("\n")}\n`,
        },
      })
      .please(),
  );
  git(workspace, "fetch", "--quiet", "origin");
  const { merged } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .mergingTipByHand("merged", { at, tip: earlierTrunk })
      .please(),
  );
  expect(git(workspace, "rev-parse", `${merged}^2`)).toBe(earlierTrunk);
  await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .pushingToStoryBranch("publishedMerge", { at, branch })
      .please(),
  );

  const storyLines = [...earlierLines];
  storyLines[0] = "the story's line";
  await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .editing("storyEdit", {
        at,
        files: { "shared.txt": `${storyLines.join("\n")}\n` },
      })
      .please(),
  );
  commitBacklogCompletion(workspace, "Change the shared file and complete");
  const { storyTip } = await performCheckoutWork(
    checkout,
    makeMe.aCheckoutWork
      .pushingToStoryBranch("storyTip", { at, branch })
      .please(),
  );
  const laterLines = [...earlierLines];
  laterLines[8] = "trunk's line";
  const { trunkTip } = await performCheckoutWork(
    project,
    makeMe.aCheckoutWork
      .publishingTrunkWork("trunkTip", {
        at,
        files: {
          "trunk-only.txt": "trunk-only.txt\n",
          "shared.txt": `${laterLines.join("\n")}\n`,
        },
      })
      .please(),
  );
  const story = storyBranchIntegration(origin, claimed, { storyTip, trunkTip });
  return { refinement, story };
}

// Integrates that execution onto trunk and answers the accepted revision with
// the paths it delivers from the trunk tip it was published onto: the story's
// own, never what only trunk changed, before or during execution.
async function integratedOntoTrunk(
  origin: StartOrigin,
  story: Awaited<
    ReturnType<typeof storyBranchExecutionAfterRefinement>
  >["story"],
) {
  const { trunkTip, storyTip } = story;
  const integrated = z
    .looseObject({ receipt: z.looseObject({ sha: z.string() }) })
    .parse(await story.integrated());
  expect(integrated).toMatchObject({
    classification: "published",
    landing: { state: "recorded" },
  });
  const accepted = integrated.receipt.sha;
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(accepted);
  expect(git(origin.origin, "rev-parse", `${accepted}^1`)).toBe(trunkTip);
  expect(git(origin.origin, "rev-parse", `${accepted}^2`)).toBe(storyTip);
  const delivered = git(
    origin.origin,
    "diff",
    "--name-only",
    trunkTip,
    accepted,
  ).split("\n");
  expect(delivered).toEqual(
    expect.arrayContaining(["shared.txt", "story.txt"]),
  );
  expect(delivered).not.toContain("trunk-only.txt");
  expect(delivered).not.toContain("merged-trunk-only.txt");
  // The story tip holds the trunk file its branch merged during execution.
  expect(git(origin.origin, "show", `${storyTip}:merged-trunk-only.txt`)).toBe(
    "merged-trunk-only.txt",
  );
  expect(
    git(origin.origin, "show", `${trunkTip}:shared.txt`).split("\n"),
  ).toEqual(
    sharedLines.map((line, index) =>
      index === 4
        ? "trunk's earlier line"
        : index === 8
          ? "trunk's line"
          : line,
    ),
  );
  return { accepted, delivered };
}

// The refined story's execution integrated onto trunk, with its launch record.
export async function landedStoryBranch(
  dashboard: DashboardServer,
  origin: StartOrigin,
  native: FakeCodex,
) {
  const { refinement, story } = await storyBranchExecutionAfterRefinement(
    dashboard,
    origin,
    native,
  );
  // Before it lands, the claimed launch with its workspace is no landed run.
  expect((await claimedRecord(dashboard)).landing).toBeUndefined();
  const { accepted, delivered } = await integratedOntoTrunk(origin, story);
  const record = await claimedRecord(dashboard);
  return { refinement, story, accepted, delivered, record };
}
