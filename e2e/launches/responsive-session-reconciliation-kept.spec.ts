// A reconciled start stays reconciled on this machine
// (../../dashboard/src/startupReconciliation.ts): once a page found a settled Take
// reconciled with published state, its attempt keeps that, so a story
// another writer then removes leaves no Startup recovery item after a
// reload, a server restart on the same machine, or on a second page. A Take
// no page reconciled before its story was removed reconciles on the next
// page once GitHub confirms the shown revision contains it.

import {
  attempts,
  recordsOf,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  storyCardSessions,
  expectSettledPage,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import {
  recoveryOf,
  removeQueuedStory,
  restart,
  startExecution,
} from "../../dashboard/test-support/responsiveRecovery.ts";
// The worker prepares the queued Claude origin and preview inputs before a
// case starts (queuedClaudePreviewTest), so no case pays that cold shared
// preparation in its own default budget.
import {
  openStories,
  queuedClaudePreviewTest as test,
} from "../../dashboard/test-support/responsiveStart.ts";
import type { Locator, Page } from "@playwright/test";

test.use({ projectFolders: ["open-dough"], launchTimeoutMs: 60_000 });

// The page shows the revision read, with Story A gone, Story B's actions
// available once this machine's attempts are read, and no Startup recovery.
async function expectRemovedSettled(page: Page, revision: string) {
  await expectSettledPage(page);
  const { board, backlog, taken, recentlyDone } = parts(page);
  await expect(page.getByRole("status").first()).toContainText(
    `Published work read at revision ${revision.slice(0, 7)}`,
  );
  await expect(
    board
      .locator("[data-story-card]")
      .and(page.getByRole("article", { name: "Story A" })),
  ).toHaveCount(0);
  await expect(sessionEntriesIn(taken)).toHaveCount(0);
  await expect(sessionEntriesIn(recentlyDone)).toHaveCount(0);
  const other = backlog.getByRole("article", { name: "Story B" });
  await expect(other.getByRole("button", { disabled: true })).toHaveCount(0);
  await expect(recoveryOf(page)).toHaveCount(0);
}

// The Taken card shows its session with every action available.
async function expectTakenSettled(takenStory: Locator) {
  await expect(storyCardSessions(takenStory)).toHaveCount(1, {
    timeout: 60_000,
  });
  await expect(takenStory.getByRole("button", { disabled: true })).toHaveCount(
    0,
  );
}

test("a reconciled Take whose story is then removed leaves no recovery after a reload, a restart, or on a second page", async ({
  page,
  dashboard,
  origin,
  github,
}) => {
  const { published, story, takenStory } = await openStories(page, origin);
  await startExecution(page, story);
  await expectTakenSettled(takenStory);
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.reconciledAt, {
      timeout: 30_000,
    })
    .toBeDefined();
  const reads = collectAuthenticatedReads(page);

  await removeQueuedStory(origin);
  const removal = (await origin.originGit("rev-parse", "main")).trim();
  await page.reload();
  await expectRemovedSettled(page, removal);
  await page.reload();
  await expectRemovedSettled(page, removal);

  const restarted = await restart(dashboard, origin, github);
  try {
    await page.reload();
    await expectRemovedSettled(page, removal);
    const second = await page.context().newPage();
    const secondReads = collectAuthenticatedReads(second);
    await second.goto("/");
    await expectRemovedSettled(second, removal);
    expect(await attempts(restarted)).toEqual([
      expect.objectContaining({
        outcome: expect.objectContaining({ kind: "launched" }),
        reconciledAt: expect.any(String),
      }),
    ]);
    expect(
      [...reads, ...secondReads].filter((url) => url.includes("&contains=")),
    ).toEqual([]);
    expect(published.compares).toEqual([]);
    expect(restarted.claudeLaunchCalls()).toHaveLength(1);
    expect(await recordsOf(restarted, "open-dough")).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({ title: "Story A" }),
      }),
    ]);
  } finally {
    await restarted.close();
  }
});

test("a Take no page reconciled before its story was removed reconciles on a new page with one containment read", async ({
  page,
  dashboard,
  origin,
}) => {
  const push = origin.holdPushes();
  const { published, story } = await openStories(page, origin);
  await startExecution(page, story);
  await expect.poll(() => push.isHeld(), { timeout: 30_000 }).toBe(true);
  const context = page.context();
  await page.close();
  push.release();
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.outcome?.kind, {
      timeout: 60_000,
    })
    .toBe("launched");
  const [settled] = await attempts(dashboard);
  expect(settled?.reconciledAt).toBeUndefined();
  const accepted = (await origin.originGit("rev-parse", "main")).trim();
  expect(settled?.publication).toEqual({
    kind: "published",
    revision: accepted,
  });

  await removeQueuedStory(origin);
  const removal = (await origin.originGit("rev-parse", "main")).trim();
  const next = await context.newPage();
  const reads = collectAuthenticatedReads(next);
  await next.goto("/");
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.reconciledAt, {
      timeout: 30_000,
    })
    .toBeDefined();
  await expectRemovedSettled(next, removal);
  expect(
    reads
      .filter((url) => url.includes("&contains="))
      .map((url) => new URL(url).search),
  ).toEqual([`?source=open-dough&revision=${removal}&contains=${accepted}`]);
  expect(published.compares).toEqual([]);
  expect(await recordsOf(dashboard, "open-dough")).toEqual([
    expect.objectContaining({
      request: expect.objectContaining({ title: "Story A" }),
    }),
  ]);
});
