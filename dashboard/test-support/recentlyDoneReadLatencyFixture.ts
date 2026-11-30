// Slow done-record reads leave Taken owners, preparation, and slice clocks
// readable. The catalog places done cards and local sessions before their
// records arrive; cards fill when answered and keep their place on timeout.
// Timed-out record/catalog reads are Recently done gaps, retried on the detail
// recovery schedule, without failing project membership. The origin publishes
// sliceClockRecords.ts plus two rendered done records/catalog and holds the
// selected read. Synthetic Claude supplies sessions, page time is paused, and
// the page and its regular authenticated requests determine the result.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import type { Page } from "@playwright/test";
import { serveCommitted } from "./committedFiles.ts";
import { expect, pausePageClockAt } from "./dashboardTest.ts";
import {
  expectMembership,
  parts,
  shortRevision,
  sessionEntryShowing,
} from "./dashboardPage.ts";
import {
  asksForDoneRecord,
  holdDoneRead,
  isDoneCatalog,
} from "./recentlyDoneReads.ts";
import { keepLaunchRecords } from "./support/launchStore.ts";
import type { DashboardServer } from "./support/dashboardServer.ts";
import {
  afterTake,
  committedClockRecords,
  files,
  opened,
  repository,
  revision,
  stories,
} from "./sliceClockRecords.ts";
import {
  doneRecordAt,
  executed,
  removedQueued,
} from "./recentlyDoneRecords.ts";
import { describedRevisions } from "./describedRevisions.ts";
import { sessionsOutsideDoneStories } from "./recentlyDoneColumn.ts";

const hour = 60 * 60_000;
const isHeldRecord = asksForDoneRecord(doneRecordAt(executed.identity));
export const isHeldCatalog = isDoneCatalog;
// The slice clock records, then two done records beside them with the
// catalog completion rebuilds.
const { done } = describedRevisions(
  makeMe.aRepository
    .withRevision("clock", { files })
    .withRevision("done", {
      doneRecords: [
        makeMe.aDoneRecord
          .with({
            ...executed,
            completedAt: new Date(opened.getTime() - 2 * hour).toISOString(),
            developer: "Terry Yin",
          })
          .please(),
        makeMe.aDoneRecord
          .with({
            ...removedQueued,
            completedAt: new Date(opened.getTime() - 24 * hour).toISOString(),
            developer: "Terry Yin",
          })
          .please(),
      ],
    })
    .please(),
  { clock: revision, done: revision },
);

export async function openedWithHeldDoneRecord(
  page: Page,
  dashboard: DashboardServer,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
  isHeld: (query: URLSearchParams) => boolean = isHeldRecord,
) {
  const closedId = dashboard.claudeListsSession({
    name: executed.title,
    cwd: dashboard.home,
    startedAt: opened.getTime() - 4 * hour,
  });
  keepLaunchRecords(dashboard, [
    ...sessionsOutsideDoneStories(dashboard, opened.getTime(), {
      adHoc: true,
      queued: true,
    }),
    makeMe.aLaunchRecord
      .executing(executed)
      .inClaudeSession({ sessionId: closedId })
      .launchedAt(new Date(opened.getTime() - 4 * hour).toISOString())
      .markedDoneAt(new Date(opened.getTime() - hour).toISOString())
      .please(),
  ]);
  await pausePageClockAt(page, opened);
  const { published } = await committedClockRecords(afterGitHubStops, {
    contents: done.files,
  });
  const { held, release } = await holdDoneRead(page, isHeld);
  serveCommitted(page, repository, published, published);
  await page.goto("/");
  await expectMembership(page, {
    taken: stories.map(({ title }) => title),
    backlog: [],
  });
  await expect.poll(held).toBe(1);
  const { taken, recentlyDone, problem, readRevision } = parts(page);
  // Every Taken card's detail has answered, so the held read is the only one
  // a run to the wait bound can leave unanswered.
  await expect(taken.getByText(/^Reading .*…$/)).toHaveCount(0);
  // Holding a done-record body leaves membership free to finish. Wait for that
  // settle before a later `clock.runFor` of the shared wait bound: otherwise a
  // still-open observation's bound fires and arms project detail recovery even
  // though only the column's record read was meant to time out. A held catalog
  // is part of the observation, so settle waits for the bound instead.
  if (isHeld !== isHeldCatalog) {
    await expect(readRevision).toContainText(
      `Published work read at revision ${shortRevision(published.revision)}`,
    );
    await expect(problem).toHaveCount(0);
  }
  return {
    card: taken.getByRole("article", { name: afterTake }),
    recent: recentlyDone,
    closed: sessionEntryShowing(recentlyDone, `claude:${closedId}`),
    problem,
    release,
  };
}
