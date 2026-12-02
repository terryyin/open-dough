// Recovery publishes only current observation facts and obeys check/admission
// gates: revision or project replacement abandons obsolete answers; outstanding
// transient recovery excludes checks; a standing rate limit postpones recovery
// demand. Visibility and shared-wait lease:
// ./transient-recovery-lifecycle.spec.ts. The test controls the page clock
// and exact pinned read responses while ordinary records come from Git.

import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import {
  holdRefreshRecord,
  releaseRefreshReads,
} from "../../dashboard/test-support/refreshReadHolds.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { publishMovingHistory } from "../../dashboard/test-support/publishedMovingOrigin.ts";
import {
  checksAskedWhilePassing,
  passTimeUntilChecked,
  setPageVisibility,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  expectSettledPage,
  shortRevision,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { selectSettledDoughnut } from "../../dashboard/test-support/doughnutJourney.ts";
import { limitSaid } from "../../dashboard/test-support/limitNotice.ts";
import {
  filesBesideUnreachable,
  opened as limitedOpened,
  plannedTitle,
  repository,
  titlesBesideUnreachable,
  unreachableGap,
  unreachableSeed,
  unreachableTitle,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import {
  isCheck,
  untilPageReadsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  dashboardStory,
  refreshHistory,
  titlesOfA,
  titlesOfB,
} from "../../dashboard/test-support/refreshJourney.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import {
  inspectedDetail,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  detailRecovery,
  openThenFailCheck,
} from "../../dashboard/test-support/transientRecoveryPage.ts";

test.afterEach(({ page }) => {
  releaseRefreshReads(page);
});

const temporaryReadFailure = {
  error: "The local authenticated read could not be reached.",
  recovery: "transient" as const,
};
const opened = new Date("2026-09-20T08:30:00.000Z");

test("recovery discovering a new revision replaces the snapshot with current facts", async ({
  page,
  afterGitHubStops,
  dashboard,
}) => {
  await pausePageClockAt(page, opened);
  const origin = await publishMovingHistory(
    page,
    refreshHistory(),
    "A",
    afterGitHubStops,
  );
  const { A: revisionA, B: revisionB } = origin.revisions;
  const routedTrunk = () =>
    remoteBranchHead(
      gitHubRepositoryUrl("terryyin/open-dough"),
      "refs/heads/main",
      { cwd: dashboard.home, env: { HOME: dashboard.home }, maxBuffer: 4096 },
    );
  expect(await routedTrunk()).toBe(revisionA);
  const restoreMain = await openThenFailCheck(page, origin, titlesOfA);
  restoreMain();
  origin.advanceTo("B");
  expect(await routedTrunk()).toBe(revisionB);
  await passTimeUntilChecked(page);
  await untilPageReadsAnswered(page);
  await expectSettledPage(page, titlesOfB);
  await expect(parts(page).readRevision).toContainText(
    shortRevision(revisionB),
  );
  await expect(parts(page).problem).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("as published at A");
});

test("switching projects abandons a late detail answer from the previous observation", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const origin = await publishMovingHistory(
    page,
    refreshHistory(),
    "A",
    afterGitHubStops,
  );
  const detail = await holdRefreshRecord(
    page,
    origin.revisions.A,
    ".planning/seeds/SEED-021-progress.md",
  );
  await page.goto("/");
  await expectMembership(page, titlesOfA);
  await expect.poll(detail.held).toBe(1);
  const card = storyCard(parts(page).backlog, dashboardStory);
  await inspectedDetail(card);
  await expect(card).toContainText("Reading preparation…");

  const shown = await selectSettledDoughnut(page);
  detail.release();
  await expect(parts(page).readRevision).toContainText(
    shortRevision(shown.revision),
  );
  await expect(shown.link).toBeFocused();
  await expect(page.locator("body")).not.toContainText(dashboardStory);
  await expect(page.locator("body")).not.toContainText("as published at A");
  await expect(parts(page).notice).toBeEmpty();
});

test("outstanding detail recovery excludes revision checks until it settles", async ({
  page,
}) => {
  await pausePageClockAt(page, limitedOpened);
  const published = publishes({ files: filesBesideUnreachable });
  const revision = serveCommitted(page, repository, published, published);
  const unreachable = await holdRefreshRecord(page, revision, unreachableSeed);
  unreachable.failWith(temporaryReadFailure, { persistent: true });
  await page.goto("/");
  await expectSettledPage(page, titlesBesideUnreachable);
  const { backlog, problem, readRevision } = parts(page);
  const unreachableCard = storyCard(backlog, unreachableTitle);
  await expect(unreachableCard).toContainText(unreachableGap);
  await expect(problem).toContainText(detailRecovery);
  await untilPageReadsAnswered(page);

  await test.step("while transient recovery stands, no revision check is asked before the due recovery", async () => {
    expect(await checksAskedWhilePassing(page, 14_000)).toBe(0);
    await expect(readRevision).toContainText(shortRevision(revision));
    await expect(storyCard(backlog, plannedTitle)).toBeVisible();
  });

  await test.step("due recovery heals the gap and then checks may resume", async () => {
    unreachable.release();
    await page.clock.runFor(1_250);
    await untilPageReadsAnswered(page);
    await expect(unreachableCard).not.toContainText(unreachableGap);
    await expect(problem).toHaveCount(0);
    expect(await checksAskedWhilePassing(page, 16_000)).toBe(1);
  });
});

test("a rate limit during transient recovery postpones recovery demand until the wait ends", async ({
  page,
}) => {
  await pausePageClockAt(page, limitedOpened);
  const published = publishes({ files: filesBesideUnreachable });
  const revision = serveCommitted(page, repository, published, published);
  const reads = collectAuthenticatedReads(page);
  const unreachable = await holdRefreshRecord(page, revision, unreachableSeed);
  unreachable.failWith(temporaryReadFailure, { persistent: true });
  await page.goto("/");
  await expectSettledPage(page, titlesBesideUnreachable);
  await expect(parts(page).problem).toContainText(detailRecovery);
  await untilPageReadsAnswered(page);

  // The next recovery receives a typed wait from the authenticated boundary.
  unreachable.failWith(
    {
      error: `GitHub limited the rate of the local GitHub CLI's requests (HTTP 429) while reading ${unreachableSeed} at ${revision}. Reading resumes in 2 seconds.`,
      retryAfterSeconds: 2,
    },
    { persistent: true },
  );
  await page.clock.runFor(15_250);
  await expect(parts(page).problem).toContainText(limitSaid);
  // The limit is shown before the rest of that recovery read is answered;
  // hiding the page while it is outstanding would release it unsettled.
  await untilPageReadsAnswered(page);
  const afterLimit = reads.length;
  await setPageVisibility(page, "hidden");
  await setPageVisibility(page, "visible");
  expect(await checksAskedWhilePassing(page, 1_750)).toBe(1);
  expect(reads.slice(afterLimit).filter((url) => !isCheck(url))).toEqual([]);

  unreachable.release();
  expect(await checksAskedWhilePassing(page, 750)).toBe(0);
  const recoveredReads = reads
    .slice(afterLimit)
    .map((url) => new URL(url).searchParams);
  expect(
    recoveredReads.filter(
      (query) =>
        query.get("source") === "open-dough" &&
        query.get("revision") === revision &&
        query.get("path") === unreachableSeed,
    ),
  ).toHaveLength(1);
  await expect(parts(page).problem).toHaveCount(0);
  await expect(
    storyCard(parts(page).backlog, unreachableTitle),
  ).not.toContainText(unreachableGap);
});
