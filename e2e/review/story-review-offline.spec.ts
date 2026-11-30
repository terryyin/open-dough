import { renameSync } from "node:fs";
import { openIntentReviewChanges } from "../../dashboard/test-support/reviewChangesPage.ts";
import { test } from "../../dashboard/test-support/support/preparationPage.ts";
import {
  commitAllAs,
  push,
  yui,
} from "../../dashboard/test-support/support/storyReviewTrunkCommits.ts";
import {
  openTaken,
  trunkModeStory,
} from "../../dashboard/test-support/support/storyReviewTrunkMode.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

test.use({
  originRepository: trunkModeStory({ published: 2, unpublished: true }),
});

const changedFile = "Modified src/a.ts";
const notSynced =
  /Review not refreshed: origin could not be synced \(fatal: .+ does not appear to be a git repository\)\./;
const lastSynced = /What is shown was last synced at \S.*\./;

function takeOriginOffline(origin: string) {
  const away = `${origin}-away`;
  renameSync(origin, away);
  return away;
}

test("a synced Taken review stays readable while origin is unreachable and advances once it returns", async ({
  page,
  origin,
}) => {
  const card = await test.step("Given Story A is Taken", () =>
    openTaken(page, origin));
  await test.step("And I reviewed the Taken story while origin was reachable", async () => {
    const review = await openIntentReviewChanges(page, card);
    await review.files.showOnlyChanged();
    await review.files.expectTreeRows(["src", "  a.ts", "d.md"]);
    await review.returnToDevelopment();
  });
  const away = await test.step("When origin becomes unreachable", () =>
    takeOriginOffline(origin.origin));
  const review = await test.step("And I reopen the review", () =>
    openIntentReviewChanges(page, card));
  await test.step("Then the last synced comparison appears with the sync notice", async () => {
    await review.expectFeedback(notSynced);
    await review.expectFeedback(lastSynced);
    await review.files.expectTreeRows(["src", "  a.ts", "d.md"]);
  });
  await test.step("And the review offers no initial-sync retry", () =>
    review.expectRetrySyncUnavailable());
  await test.step("When I select the added file", () =>
    review.files.choose("Added d.md"));
  await test.step("Then I see its added line", () =>
    review.diffs.expectShows("Added d.md", "+"));
  await test.step("When I select src/a.ts", () =>
    review.files.choose(changedFile));
  await test.step("Then I see its exact changed lines", () =>
    review.diffs.expectChangedLines(changedFile, {
      removed: ["-a 0"],
      added: ["+a one"],
    }));
  const offline =
    await test.step("When I refresh while origin is still unreachable", () =>
      review.refreshAndAnswer());
  await test.step("Then the comparison, selection and notice stay", async () => {
    await offline.expectFeedback(notSynced);
    await offline.files.expectSelected(changedFile);
    await offline.diffs.expectShows(changedFile, "+a one");
  });
  await test.step("When origin returns", () => {
    renameSync(away, origin.origin);
  });
  await test.step("And the agent publishes again", () => {
    makeMe
      .theWorkspace(origin.project)
      .writeAt("more.md", "another published change\n")
      .please();
    commitAllAs(origin.project, "Continue Story A", yui);
    push(origin.project);
  });
  const online = await test.step("And I refresh the review", () =>
    offline.refreshAndAnswer());
  await test.step("Then the comparison advances and the notice clears", async () => {
    await online.files.expectTreeRows(["src", "  a.ts", "d.md", "more.md"]);
    await online.expectNoText("Review not refreshed:");
  });
  await test.step("And src/a.ts stays selected with its diff", async () => {
    await online.files.expectSelected(changedFile);
    await online.diffs.expectShows(changedFile, "+a one");
  });
});
