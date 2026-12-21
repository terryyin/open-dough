// What a Board visit costs the browser's connection when the machine and the
// project keep a long history the Board does not show: only the Done work on
// the shown stories may travel.

import {
  parts,
  storyCardDoneDisclosure,
} from "../../dashboard/test-support/dashboardPage.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import {
  openUntilRead,
  reloadUntilRead,
  untilPageReadsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { publishedSessionOnDoneStory } from "../../dashboard/test-support/recentlyDoneColumn.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { keepLaunchStore } from "../../dashboard/test-support/support/launchStore.ts";
import {
  otherStoriesDoneSessions,
  otherStoriesPublishedRecords,
} from "../../dashboard/test-support/support/otherStoriesHistory.ts";
import { expect } from "../../dashboard/test-support/support/pageTest.ts";
import { sessionRecordFiles } from "../../dashboard/test-support/support/sessionRecordFiles.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  publishOrigin,
  titleA,
} from "../../dashboard/test-support/support/unreadReportPage.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { watchResponses } from "./browserTraffic.ts";
import { ConnectionMark } from "./connectionMark.ts";
import { test } from "./trafficTest.ts";

// Nine unchanged runs moved 452,780 to 453,276 bytes for the opening and
// 449,097 to 449,105 for the reload. The scripts are most of it (see
// ./board-traffic.spec.ts). About 17 kB of headroom leaves room for ordinary
// page growth; the whole history of either kind adds at least 39 kB.
const visitLimit = 470_000;
// The data reads of those visits moved 11,862 to 11,871 bytes and 10,482 to
// 10,490. With every Done session in the Sessions answer they moved 78,969 and
// 55,270; with every published record, 51,581 and 50,199. The 2.1 kB of
// headroom leaves room for longer answers and headers, and the whole history
// of either kind passes the limit more than three times over.
const dataReadsLimit = 14_000;

const historySize = 500;
const minute = 60_000;
const finishedStory = {
  identity: "SEED-900#finished",
  title: "Finished story",
};

test("opening and reloading a Board beside a long Done history brings only the history it shows", async ({
  page,
  origin,
  dashboard,
  traffic,
}) => {
  // The server applies retention against its wall clock.
  const openedAt = Date.now();
  const at = (minutesAgo: number) =>
    new Date(openedAt - minutesAgo * minute).toISOString();
  const shownRecord = makeMe.aSessionRecord
    .forExecutionOf(finishedStory.identity)
    .closedAt(at(60))
    .please();
  const doneOnCard = (sessionId: string, minutesAgo: number) =>
    makeMe.aLaunchRecord
      .executing({ identity: queuedIdentity, title: titleA })
      .inClaudeSession({ sessionId })
      .launchedAt(at(minutesAgo))
      .markedDoneAt(at(minutesAgo - 30))
      .please();

  await test.step(`Given ${String(historySize)} Done sessions on stories the Board does not show, and two on a shown one`, () => {
    keepLaunchStore(dashboard, {
      "open-dough": [
        ...otherStoriesDoneSessions(historySize, openedAt),
        doneOnCard("shown-earlier", 180),
        doneOnCard("shown-later", 120),
      ],
    });
  });
  await test.step(`And ${String(historySize)} published records on such stories, and one on a shown Done story`, () =>
    origin.publishRevision({
      message: "Publish the finished work",
      doneRecords: [
        makeMe.aDoneRecord
          .completed({ ...finishedStory, completedAt: at(60) })
          .please(),
      ],
      files: sessionRecordFiles([
        ...otherStoriesPublishedRecords(historySize, at(24 * 60)),
        shownRecord,
      ]),
    }));
  const responses =
    await test.step("And that Board is published with page polling paused", async () => {
      await publishOrigin(page, origin);
      await pausePageClockAt(page, new Date(openedAt));
      return watchResponses(page);
    });

  const card = storyCard(parts(page).backlog, titleA);
  for (const { visit, navigate } of [
    { visit: "open", navigate: openUntilRead },
    { visit: "reload", navigate: reloadUntilRead },
  ])
    await test.step(`When I ${visit} the Board`, async () => {
      const bytes = traffic.startWindow();
      const dataReadBytes = responses.startWindow();
      await navigate(page);
      await test.step("Then its card is readable with its Done count", async () => {
        await expect(card).toBeVisible();
        await expect(
          storyCardDoneDisclosure(card).getByText("2", { exact: true }),
          "Done sessions the card counts",
        ).toBeVisible();
      });
      await test.step("And the Done story shows its published session", async () => {
        // The server's first answer reads every published record from Git, so
        // only the rendering after it is held to the expectation's timeout.
        await untilPageReadsAnswered(page);
        await expect(
          publishedSessionOnDoneStory(
            parts(page).recentlyDone,
            finishedStory.title,
            shownRecord.sessionId,
          ),
        ).toBeVisible();
      });
      await test.step("And the Board is connected to its updates", () =>
        new ConnectionMark(page).shows("connected"));
      await test.step("And the visit stays within its transfer limits", async () => {
        await responses.settled();
        const moved = { data: await dataReadBytes(), total: bytes() };
        expect
          .soft(moved.data, `bytes of data reads to ${visit} the Board`)
          .toBeLessThan(dataReadsLimit);
        expect
          .soft(moved.total, `bytes to ${visit} the Board, whole connection`)
          .toBeLessThan(visitLimit);
      });
    });
});
