// A missing detail of a revision the dashboard shows stays labeled and is
// read again only when the page is reloaded. A detail still unread when the
// read's wait bound gives it up recovers on the page's transient schedule at
// that same revision. Failed checks and reads of a newly found commit:
// ./auto-refresh-recovery.spec.ts. The page, its local authenticated read
// boundary, and the shared interpretation are the production ones. The test
// holds the browser's pinned record request and advances the page clock.

import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import type { Page } from "@playwright/test";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  shortRevision,
  expectMembership,
  expectOwnersNotRecorded,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  checksAskedWhilePassing,
  expectSteadyPace,
  openSettledAtA,
  passTimeUntilChecked,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  holdRefreshRecord,
  releaseRefreshReads,
} from "../../dashboard/test-support/refreshReadHolds.ts";
import { observeRefreshRecordRequests } from "../../dashboard/test-support/refreshRecordRequests.ts";
import { titlesOfB } from "../../dashboard/test-support/refreshJourney.ts";
import {
  reloadUntilRead,
  whileNotingChecks,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

test.afterEach(({ page }) => {
  releaseRefreshReads(page);
});

const claimsStory = "Publish shared backlog claims";
const claimsRecord = ".planning/seeds/SEED-040-claims.md";
const gap = "The canonical record could not be read for preparation facts.";

// Reloading the page reads the claims record at B and closes its gap,
// reading nothing at any other revision.
async function expectGapClosedAtB(page: Page, revisionB: string) {
  const records = observeRefreshRecordRequests(page);
  const { backlog, problem, readRevision } = parts(page);
  const claimsCard = backlog.getByRole("article", { name: claimsStory });
  const from = records.mark();
  await reloadUntilRead(page);
  await expect(claimsCard).toBeVisible();
  await expectSettledPage(page);
  await expectOwnersNotRecorded(page);
  await expect(claimsCard).not.toContainText(gap);
  await (await storyInspect(claimsCard)).click();
  await expect(claimsCard).toContainText(`${claimsStory}, as published at B.`);
  await expect(readRevision).toContainText(shortRevision(revisionB));
  await expect(problem).toHaveCount(0);
  await expect
    .poll(() => records.since(from))
    .toContain(`${claimsRecord}?revision=${revisionB}`);
  expect(
    records
      .since(from)
      .every((read) => read.endsWith(`?revision=${revisionB}`)),
  ).toBe(true);
}

test("auto refresh recovery: an unavailable detail of B stays labeled, is not read again while main stays at B, and a reload reads it at the same revision", async ({
  page,
  afterGitHubStops,
}) => {
  const records = observeRefreshRecordRequests(page);
  const origin = await openSettledAtA(page, afterGitHubStops);
  const { B: revisionB } = origin.revisions;
  const { backlog, problem, readRevision } = parts(page);
  const claims = await holdRefreshRecord(page, revisionB, claimsRecord);
  claims.failWith(
    {
      error: `The published record is missing while reading ${claimsRecord} at ${revisionB}.`,
    },
    { persistent: true },
  );
  origin.advanceTo("B");
  const claimsCard = backlog.getByRole("article", { name: claimsStory });

  await test.step("B is shown, with the unavailable record labeled on its own card", async () => {
    expect(await passTimeUntilChecked(page)).toBeLessThanOrEqual(15_250);
    await expectSettledPage(page, titlesOfB);
    await expectOwnersNotRecorded(page);
    await expect(readRevision).toContainText(shortRevision(revisionB));
    await expect(claimsCard).toContainText(gap);
    await expect(problem).toHaveCount(0);
  });

  await test.step("unchanged checks never read the detail again", async () => {
    const from = records.mark();
    await whileNotingChecks(page, async (askedAfter) => {
      for (let check = 0; check < 2; check += 1) {
        expectSteadyPace(await passTimeUntilChecked(page));
        expect(await askedAfter()).toHaveLength(check + 1);
      }
    });
    expect(records.since(from)).toEqual([]);
    await expect(claimsCard).toContainText(gap);
  });

  await test.step("a reload reads the record again at B, and the gap closes", async () => {
    claims.release();
    await expectGapClosedAtB(page, revisionB);
  });
});

test("auto refresh recovery: a detail of B still unread at the wait bound is labeled as a gap, the failed attempt says B's membership was read, and the page's recovery reads the detail at B without reload", async ({
  page,
  afterGitHubStops,
  dashboard,
}) => {
  const records = observeRefreshRecordRequests(page);
  const origin = await openSettledAtA(page, afterGitHubStops);
  const { A: revisionA, B: revisionB } = origin.revisions;
  expect(
    await remoteBranchHead(
      gitHubRepositoryUrl("terryyin/open-dough"),
      "refs/heads/main",
      {
        cwd: dashboard.home,
        env: { HOME: dashboard.home },
        maxBuffer: 4096,
      },
    ),
  ).toBe(revisionA);
  const { backlog, problem, readRevision } = parts(page);
  origin.advanceTo("B");
  expect(
    await remoteBranchHead(
      gitHubRepositoryUrl("terryyin/open-dough"),
      "refs/heads/main",
      {
        cwd: dashboard.home,
        env: { HOME: dashboard.home },
        maxBuffer: 4096,
      },
    ),
  ).toBe(revisionB);
  const claims = await holdRefreshRecord(page, revisionB, claimsRecord);
  const claimsCard = backlog.getByRole("article", { name: claimsStory });
  const readAtB = `after reading the published work at revision ${shortRevision(revisionB)}`;

  await test.step("B's membership is shown while one of its records is still being read", async () => {
    expectSteadyPace(await passTimeUntilChecked(page));
    await expectMembership(page, titlesOfB);
    await expect.poll(claims.held).toBe(1);
    await expect(claimsCard).toContainText("Reading preparation…");
    // Independent profiles must land before the wait bound so this journey
    // isolates the held preparation detail; under CI load they can otherwise
    // share the bound and leave a second recovery gap.
    await expectOwnersNotRecorded(page);
  });

  await test.step("at the wait bound the unread record is labeled as a gap, and the failed attempt says B's membership was read", async () => {
    await page.clock.runFor(30_000);
    await expect(problem).toContainText(
      "GitHub did not answer within 30 seconds, so the read was given up.",
    );
    await expect(problem).toContainText(readAtB);
    await expect(problem).toContainText("What is shown is what it read");
    await expect(problem).not.toContainText("added nothing");
    await expect(problem).toContainText("this page reads it");
    await expect(claimsCard).toContainText(gap);
    await expectSettledPage(page);
    // Failed after-membership attempt: short revision is in the alert (readAtB).
  });

  await test.step("while recovery waits, checks do not run and the gap stays", async () => {
    const from = records.mark();
    expect(await checksAskedWhilePassing(page, 14_000)).toBe(0);
    expect(records.since(from)).toEqual([]);
    await expect(problem).toContainText(readAtB);
    await expect(claimsCard).toContainText(gap);
  });

  await test.step("due recovery reads the record again at B, and the gap closes", async () => {
    claims.release();
    const from = records.mark();
    await page.clock.runFor(1_250);
    await expect(claimsCard).toBeVisible();
    await expectSettledPage(page);
    await expectOwnersNotRecorded(page);
    await expect(claimsCard).not.toContainText(gap);
    await (await storyInspect(claimsCard)).click();
    await expect(claimsCard).toContainText(
      `${claimsStory}, as published at B.`,
    );
    await expect(readRevision).toContainText(shortRevision(revisionB));
    await expect(problem).toHaveCount(0);
    await expect
      .poll(() => records.since(from))
      .toContain(`${claimsRecord}?revision=${revisionB}`);
  });
});
