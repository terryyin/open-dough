// A second machine with no launch records recovers sessions whose expired
// records origin's trunk pruned: Session history in Review changes finds them
// through the authenticated history read, and each opens its recorded ranges
// and diffs through the historical review and file reads. Recently done keeps
// its 30-day window, and the Board never asks for history.
import { rmSync } from "node:fs";
import path from "node:path";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  openPublishedSessionReviewChanges,
  openSessionHistory,
  returnToBoard,
  watchHistoryReads,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  advanceOriginTrunk,
  publishedPairAdding,
  trunkAdvancedWith,
} from "../../dashboard/test-support/originatingMachine.ts";
import { publishedSessionOnDoneStory } from "../../dashboard/test-support/recentlyDoneColumn.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { publishDeclaredTrunk } from "../../dashboard/test-support/support/storyCiComparisonBaseline.ts";
import { intentTrunkCompletionOntoTip } from "../../dashboard/test-support/support/intentCompletedHistory.ts";
import { sessionRecordPathBeside } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { defaultBacklogPath } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-store.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

test.use({ preparationHost: "codex", projectFolders: ["open-dough"] });

const storyTitle = "Story A";
const firstRangeFile = "first-range.txt";
const betweenFile = "another-writer.txt";
const secondRangeFile = "second-range.txt";
const standaloneFile = "standalone-session.txt";
const currentFile = "current-session.txt";
const laterFile = "after-pruning.txt";
const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60_000).toISOString();

type SessionRecord = ReturnType<typeof makeMe.aSessionRecord.please>;
const recordPath = ({ sessionId }: SessionRecord) =>
  sessionRecordPathBeside(defaultBacklogPath, sessionId);

const published = (origin: StartOrigin, record: SessionRecord) => {
  trunkAdvancedWith(origin, recordPath(record), `${JSON.stringify(record)}\n`);
  return record;
};

// Origin's trunk published a story-linked session of two ranges with another
// writer's work between them, a standalone session, and a current session;
// a later trunk commit pruned the two expired records, and trunk moved on.
async function prunedHistory(
  page: Parameters<typeof publishCommittedOrigin>[0],
  origin: StartOrigin,
) {
  await publishDeclaredTrunk(origin, intentTrunkCompletionOntoTip());
  const first = publishedPairAdding(origin, firstRangeFile);
  trunkAdvancedWith(origin, betweenFile);
  const second = publishedPairAdding(origin, secondRangeFile);
  const expiredClose = daysAgo(40);
  const linked = published(
    origin,
    makeMe.aSessionRecord
      .forStory(queuedIdentity)
      .closing(first)
      .andClosing(second)
      .closedAt(expiredClose)
      .please(),
  );
  const standalone = published(
    origin,
    makeMe.aSessionRecord
      .closing(publishedPairAdding(origin, standaloneFile))
      .closedAt(expiredClose)
      .please(),
  );
  const current = published(
    origin,
    makeMe.aSessionRecord
      .forStory(queuedIdentity)
      .closing(publishedPairAdding(origin, currentFile))
      .please(),
  );
  advanceOriginTrunk(origin, (workspace) => {
    for (const pruned of [linked, standalone])
      rmSync(path.join(workspace, recordPath(pruned)));
  });
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: trunkAdvancedWith(origin, laterFile),
    repository: "terryyin/open-dough",
    follows: true,
  });
  return { linked, standalone, current };
}

test("Session history opens a pruned linked session's ranges and a pruned standalone session's diff", async ({
  page,
  origin,
}) => {
  const { linked, standalone } =
    await test.step("Given origin pruned an expired story-linked session of two ranges and an expired standalone session", () =>
      prunedHistory(page, origin));
  const history =
    await test.step("When this machine, with no launch records, opens Session history in Review changes", async () => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await page.goto("/");
      return openSessionHistory(page);
    });
  const review =
    await test.step("And opens the linked session found through the authenticated history read", () =>
      history.open(linked.sessionId));
  await test.step("When it chooses the first range", () =>
    review.chooseRange("Published range 1 of 2"));
  await test.step("Then it shows the session's story and only the first range's file", async () => {
    await review.expectStory(queuedIdentity, []);
    await review.expectOnlyChangedFile(`Added ${firstRangeFile}`);
    await review.expectFilesLack(secondRangeFile, betweenFile, laterFile);
  });
  await test.step("When it opens that file", () =>
    review.chooseFile(`Added ${firstRangeFile}`));
  await test.step("Then the file's diff shows its added line", () =>
    review.diffs.expectLines("added", ["+trunk moved on"]));
  await test.step("When it chooses the second range", () =>
    review.chooseRange("Published range 2 of 2"));
  await test.step("Then only the second range's file shows", async () => {
    await review.expectOnlyChangedFile(`Added ${secondRangeFile}`);
    await review.expectFilesLack(firstRangeFile, betweenFile, laterFile);
  });
  await test.step("When it opens that file", () =>
    review.chooseFile(`Added ${secondRangeFile}`));
  await test.step("Then the file's diff shows its added line", () =>
    review.diffs.expectLines("added", ["+trunk moved on"]));
  const standaloneReview =
    await test.step("When it returns to the list and opens the standalone session", async () =>
      (await review.backToHistory()).open(standalone.sessionId));
  await test.step("Then it shows no story, only its own file and no shared checkout warning", async () => {
    await standaloneReview.expectStory(undefined, [queuedIdentity]);
    await standaloneReview.expectOnlyChangedFile(`Added ${standaloneFile}`);
    await standaloneReview.expectSharedCheckoutWarning(false);
  });
  await test.step("When it opens that file", () =>
    standaloneReview.chooseFile(`Added ${standaloneFile}`));
  await test.step("Then the file's diff shows its added line", () =>
    standaloneReview.diffs.expectLines("added", ["+trunk moved on"]));
});

test("Recently done keeps a current session reviewable, lists no pruned one, and the Board asks for no history", async ({
  page,
  origin,
}) => {
  const { linked, standalone, current } =
    await test.step("Given origin pruned two expired sessions and still holds a current one", () =>
      prunedHistory(page, origin));
  const historyReads = watchHistoryReads(page);
  const recent =
    await test.step("When this machine, with no launch records, opens the Board", async () => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await page.goto("/");
      return parts(page).recentlyDone;
    });
  await test.step("Then Recently done lists the current session and neither pruned one", async () => {
    await expect(
      publishedSessionOnDoneStory(recent, storyTitle, current.sessionId),
    ).toBeVisible();
    for (const pruned of [linked, standalone])
      await expect(
        publishedSessionOnDoneStory(recent, storyTitle, pruned.sessionId),
      ).toHaveCount(0);
  });
  await test.step("And the Board has asked for no session history", () => {
    expect(historyReads).toEqual([]);
  });
  await test.step("When it browses Session history to a pruned session and returns to the Board", async () => {
    await (await openSessionHistory(page)).browseTo(standalone.sessionId);
    await returnToBoard(page);
  });
  await test.step("Then the Session history action asked for session history", () => {
    expect(historyReads.length).toBeGreaterThan(0);
  });
  const review =
    await test.step("When it opens Review session changes on the current session from Recently done", () =>
      openPublishedSessionReviewChanges(
        page,
        publishedSessionOnDoneStory(recent, storyTitle, current.sessionId),
      ));
  await test.step("Then the current session's own file shows", () =>
    review.files.expectOnlyChangedFile(`Added ${currentFile}`));
});
