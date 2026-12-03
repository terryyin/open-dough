// A launch the dashboard closed as returned to the backlog reads "Returned to
// backlog" where a Done session reads "Done", under the unfinished card's Done
// disclosure while its story is queued or taken again, and inside the
// done-story card beside the story's later launch once that completes it.
// A later launch keeps its own placement and reading. A native session still
// working keeps its note, and reopening restores the native reading. How the
// dashboard closes it is
// ../../dashboard/backend-tests/sessions/agent-completion-returned-closure.spec.ts.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  expect,
  githubFor,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { rem } from "../../dashboard/test-support/boardPage.ts";
import {
  expectMembership,
  shownDoneSessionEntriesOf,
  parts,
  sessionEntryShowing,
  expectSessionReads,
  workingByCardBorder,
  sessionStateOf,
  storyCardDoneDisclosure,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { restMembershipAsked } from "../../dashboard/test-support/originObservation.ts";
import {
  doneReadsAt,
  noteDoneReads,
} from "../../dashboard/test-support/recentlyDoneReads.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  at,
  doneStories,
  publishedFiles,
  queuedIdentity,
  queuedTitle,
  repository,
  workspaceEntry,
} from "../../dashboard/test-support/recentlyDoneRecords.ts";
import {
  expectEntries,
  listed,
} from "../../dashboard/test-support/recentlyDoneColumn.ts";
import { showRecentlyDone } from "../../dashboard/test-support/recentlyDoneSessionsSidebarPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { expectSessionsSidebarSessionEntryShown } from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  idleBetweenSteps,
  markDoneAnyway,
} from "../../dashboard/test-support/support/markDone.ts";

// Marking done and reopening act in the project's execution checkout.
test.use({ projectFolders: ["open-dough"] });

const hour = 60 * 60 * 1000;
const story = { identity: queuedIdentity, title: queuedTitle };

const returnedLaunch = (now: number, sessionId: string) =>
  makeMe.aLaunchRecord
    .executing(story)
    .inClaudeSession({ sessionId })
    .launchedAt(at(now, 5 * hour))
    .completedWith({ message: "", receivedAt: at(now, 4 * hour) })
    .returnedToBacklog()
    .markedDoneAt(at(now, 4 * hour))
    .please();

test("a launch returned to the backlog reads Returned to backlog under the unfinished card while queued or taken again, and inside the done-story card beside the later launch that completes it", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const now = Date.now();
  const returnedId = listed(dashboard, now, queuedTitle, 5 * hour);
  const laterId = listed(dashboard, now, queuedTitle, 2 * hour);
  dashboard.claudeSessionBecomes(returnedId, "done-live");
  keepLaunchRecords(dashboard, [
    returnedLaunch(now, returnedId),
    makeMe.aLaunchRecord
      .executing(story)
      .inClaudeSession({ sessionId: laterId })
      .launchedAt(at(now, 2 * hour))
      .please(),
  ]);
  const origin = await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withRevision("queued", { backlog: { queued: [workspaceEntry] } })
      .withRevision("retaken", { backlog: { taken: [workspaceEntry] } })
      .withRevision("done", {
        backlog: {},
        doneRecords: [
          makeMe.aDoneRecord
            .with({
              ...story,
              completedAt: at(now, hour / 2),
              developer: "Terry Yin",
            })
            .please(),
        ],
      })
      .please(),
    { repository, trunk: "queued", afterGitHubStops },
  );
  const { queued, retaken, done } = origin.revisions;
  noteDoneReads(page);
  expectServedHomesReach(githubFor(page), repository, queued);
  await page.goto("/");
  const { board, backlog, taken, recentlyDone: recent } = parts(page);
  const returnedKey = `claude:${returnedId}`;
  const laterKey = `claude:${laterId}`;

  const expectApartFrom = async (column: typeof backlog) => {
    await expectEntries(recent, []);
    const card = storyCard(column, queuedTitle);
    const disclosure = storyCardDoneDisclosure(card);
    await expect(disclosure).toContainText("1");
    await shownDoneSessionEntriesOf(page, queuedTitle);
    const returned = sessionEntryShowing(card, returnedKey);
    await expect(sessionStateOf(returned)).toHaveText("Returned to backlog");
    const inCard = storyCardSessions(card);
    await expect(inCard).toHaveCount(1);
    await expect(inCard).toHaveAttribute("data-shows-session", laterKey);
    await expectSessionReads(inCard, workingByCardBorder);
    for (const key of [returnedKey, laterKey])
      await expect(sessionEntryShowing(board, key)).toHaveCount(1);
  };

  await test.step("while the story is queued, the returned launch sits in the card's Done disclosure and the queued card holds the later launch", async () => {
    await expectMembership(page, { taken: [], backlog: [queuedTitle] });
    expect(restMembershipAsked(origin.requests)).toEqual([]);
    await expectApartFrom(backlog);
  });

  await test.step("when the story is taken again, the later launch sits in its Taken card and the returned launch stays in that card's Done disclosure", async () => {
    origin.moveTrunk(origin.at("retaken"));
    expectServedHomesReach(githubFor(page), repository, retaken);
    await reloadUntilRead(page);
    await expectMembership(page, { taken: [queuedTitle], backlog: [] });
    expect(restMembershipAsked(origin.requests)).toEqual([]);
    await expectApartFrom(taken);
  });

  await test.step("once the later launch completes the story and is marked done, the done-story card holds both: the later reads Done, the earlier Returned to backlog", async () => {
    origin.moveTrunk(origin.at("done"));
    expectServedHomesReach(githubFor(page), repository, done);
    await reloadUntilRead(page);
    await expectMembership(page, { taken: [], backlog: [] });
    const later = sessionEntryShowing(storyCard(recent, queuedTitle), laterKey);
    await expect(sessionStateOf(later)).toHaveText("Working");
    idleBetweenSteps(dashboard, laterId);
    await markDoneAnyway(later);
    await expectEntries(recent, [queuedTitle]);
    expect(doneReadsAt(page, done)).toContain(doneStories.catalogPath);
    const inside = storyCardSessions(storyCard(recent, queuedTitle));
    await expect(inside).toHaveCount(2);
    await expect(inside.nth(0)).toHaveAttribute("data-shows-session", laterKey);
    await expect(sessionStateOf(inside.nth(0))).toHaveText("Done");
    await expect(inside.nth(1)).toHaveAttribute(
      "data-shows-session",
      returnedKey,
    );
    await expect(sessionStateOf(inside.nth(1))).toHaveText(
      "Returned to backlog",
    );
    for (const key of [returnedKey, laterKey])
      await expect(sessionEntryShowing(board, key)).toHaveCount(1);
  });
});

test("a returned launch whose native session still works keeps that note under the unfinished card, and reopening it restores its native reading", async ({
  afterGitHubStops,
  page,
  dashboard,
}) => {
  const now = Date.now();
  const returnedId = listed(dashboard, now, queuedTitle, 5 * hour);
  keepLaunchRecords(dashboard, [returnedLaunch(now, returnedId)]);
  await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", { backlog: null, files: publishedFiles() })
      .please(),
    { repository, trunk: "published", afterGitHubStops },
  );
  await page.setViewportSize({ width: 80 * rem, height: 900 });
  await page.goto("/");
  await expectMembership(page, { taken: [], backlog: [queuedTitle] });
  const { backlog, recentlyDone: recent } = parts(page);
  const returnedKey = `claude:${returnedId}`;
  const card = storyCard(backlog, queuedTitle);
  await shownDoneSessionEntriesOf(page, queuedTitle);
  const inCard = sessionEntryShowing(card, returnedKey);
  const inRecent = sessionEntryShowing(recent, returnedKey);
  const stillWorking = "Returned to backlog: Native session is still working";

  await expect(sessionStateOf(inCard)).toHaveText(stillWorking);
  await expect(inRecent).toHaveCount(0);
  const sidebar = await showRecentlyDone(page);
  await expectSessionsSidebarSessionEntryShown(
    sidebar.row(queuedTitle),
    stillWorking,
    "done",
  );

  await sidebar.open(queuedTitle).click();
  await expect.poll(() => dashboard.claudeAttaches()).toHaveLength(1);
  await expect(sidebar.row(queuedTitle)).toHaveCount(0);
  await expect(inRecent).toHaveCount(0);
  await expectSessionReads(inCard, workingByCardBorder);
  await reloadUntilRead(page);
  await expect(inRecent).toHaveCount(0);
  await expectSessionReads(inCard, workingByCardBorder);
});
