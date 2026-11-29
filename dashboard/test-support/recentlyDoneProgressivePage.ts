// How the progressive Recently done journeys
// (../../e2e/stories/recently-done-progressive-loading.spec.ts) open the page over a
// published list (./recentlyDoneProgressive.ts) and observe it: which done
// records' reads the Board requested, where the shown entries stand, when
// the page has done what a move or an answer led it to, and the open
// terminal. The column's range actions are ./recentlyDoneColumn.ts's. Nothing
// here decides what the page shows or reads.

import type { Locator, Page } from "@playwright/test";
import type { LaunchRecord } from "../src/agentLaunch.ts";
import { scrollYOf } from "./boardPage.ts";
import { untilBoardRests } from "./boardReading.ts";
import { serveCommitted } from "./committedFiles.ts";
import { expectMembership, parts } from "./dashboardPage.ts";
import { shownEntries } from "./recentlyDoneColumn.ts";
import { queuedTitle } from "./recentlyDoneRecords.ts";
import { untilPageAnsweredButChangeWaits } from "./pageRequestNotes.ts";
import { publishes } from "./support/fakeGitHub.ts";
import { movingMain, type ProgressiveHistory } from "./recentlyDoneRefresh.ts";
import { terminalPanel } from "./terminalScreenPage.ts";
import {
  keepProgressiveSessions,
  publishedWithCatalog,
  repository,
  type ProgressiveEntry,
} from "./recentlyDoneProgressive.ts";
import { noteDoneReads } from "./recentlyDoneReads.ts";

// Opens the Board over the published list, the story at `nestedIn`
// holding three sessions.
export async function opened(
  page: Page,
  dashboard: Parameters<typeof keepProgressiveSessions>[0],
  list: readonly ProgressiveEntry[],
  {
    nestedIn,
    workspaceTaken = false,
    also,
    beside,
    history,
  }: {
    readonly nestedIn?: number;
    readonly workspaceTaken?: boolean;
    readonly also?: (now: number) => readonly LaunchRecord[];
    // Files published beside the list's (`publishedWithCatalog`).
    readonly beside?: Readonly<Record<string, string>>;
    readonly history?: ProgressiveHistory;
  } = {},
) {
  const now = Date.now();
  keepProgressiveSessions(dashboard, now, list, nestedIn, {
    ...(also === undefined ? {} : { also: also(now) }),
  });
  noteDoneReads(page);
  const main =
    history === undefined
      ? undefined
      : await movingMain(page, now, list, beside, history, workspaceTaken);
  if (main === undefined) {
    const published = publishes({
      files: publishedWithCatalog(now, list, beside, workspaceTaken),
    });
    serveCommitted(page, repository, published, published);
  }
  await page.goto("/");
  await expectMembership(
    page,
    workspaceTaken
      ? { taken: [queuedTitle], backlog: [] }
      : { taken: [], backlog: [queuedTitle] },
  );
  return { recent: parts(page).recentlyDone, main };
}

// The side panel's open terminal.
export const terminalOf = (page: Page) => terminalPanel(page);

// Where the shown entries stand on the page.
export const standing = async (page: Page, recent: Locator, count: number) => {
  const shown = shownEntries(recent);
  const tops: number[] = [];
  for (let index = 0; index < count; index += 1) {
    tops.push((await shown.nth(index).boundingBox())?.y ?? Number.NaN);
  }
  return {
    tops,
    scrolled: await scrollYOf(page),
  };
};

// Waits until the page has done all that a move or an answer led it to: the
// Board has come to rest, and every request the page sent, but its waits on
// a launch attempt's next change, is answered, with nothing more asked on
// those answers. Which records were read can then be counted at once: a read
// the move or answer was to send has been sent and answered. A journey still
// holding a read waits for the Board alone (`untilBoardRests`), or for the
// reads it does not hold (`untilPageReadsAnswered`).
export async function untilPageRests(page: Page) {
  await untilBoardRests(page);
  await untilPageAnsweredButChangeWaits(page);
}
