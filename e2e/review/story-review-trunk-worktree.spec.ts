import path from "node:path";
import {
  queuedReadyRepository,
  storyA,
  storyB,
  takeRevision,
} from "../../Distribution/tests/support/queued-repository.mjs";
import {
  openIntentReviewChanges,
  type IntentReviewChanges,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { originMain } from "../../dashboard/test-support/support/sessionDialog.ts";
import { dashboardDeveloper } from "../../dashboard/test-support/support/startOriginInstallation.ts";
import { push } from "../../dashboard/test-support/support/storyReviewTrunkCommits.ts";
import { openTaken } from "../../dashboard/test-support/support/storyReviewTrunkMode.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";

const workspaceBranch = "exec/trunk-a";
const claim = takeRevision({
  story: storyA,
  queued: [storyB],
  agent: "Yui",
  committer: dashboardDeveloper,
  host: "claude",
  publisher: "another-publisher",
});

test.use({
  originRepository: queuedReadyRepository()
    .withRevision("take Story A", claim)
    .withWorkspace(workspaceBranch, {
      from: "take Story A",
      agent: claim.author.name,
    })
    .withUnpublishedRevision("First slice", {
      author: claim.author,
      files: { "slice.txt": "first slice\n" },
    })
    .please(),
});

test("a Taken Trunk story shows an empty published review until its first change is pushed", async ({
  page,
  origin,
}) => {
  const workspace = path.join(
    origin.project,
    ".worktrees",
    path.basename(workspaceBranch),
  );
  let review: IntentReviewChanges;

  await test.step("Given published trunk holds the Take and the worktree holds the first change", async () => {
    expect(await originMain(origin)).toBe(origin.revision("take Story A"));
    expect(git(workspace, "rev-parse", "HEAD")).toBe(
      origin.revision("First slice"),
    );
  });
  await test.step("When I open the Taken story's Review changes", async () => {
    review = await openIntentReviewChanges(page, await openTaken(page, origin));
  });
  await test.step("Then the review explains why no published files are listed", async () => {
    await review.expectText(
      "No changes attributed to this story on published trunk.",
    );
    await review.diffs.expectAbsent();
  });
  await test.step("When the agent publishes the first change and I refresh", async () => {
    push(workspace);
    review = await review.refreshAndAnswer();
  });
  await test.step("Then the file appears with the published diff", async () => {
    await review.files.choose("Added slice.txt");
    await review.diffs.expectShows("Added slice.txt", "+first slice");
  });
});
