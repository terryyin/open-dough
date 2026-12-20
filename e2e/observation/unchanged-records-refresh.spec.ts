// A code-only trunk publication keeps the displayed planning facts. The
// Board requests their next pin through the authenticated boundary, while
// GitHub supplies only the remaining history evidence.

import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import { publishedSessionOnDoneStory } from "../../dashboard/test-support/recentlyDoneColumn.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { boardRecordReadsAt } from "../../dashboard/test-support/boardRecordReadNotes.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { readsBesideChecks } from "../../dashboard/test-support/originObservation.ts";
import { passTimeUntilChecked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  boardTransfers,
  sessionPublication,
  donePath,
  expectSettledAt,
  opened,
  planPath,
  refreshHistory,
  repository,
  seedPath,
} from "../../dashboard/test-support/unchangedRecordsRefresh.ts";

const doneRecord = donePath.split("/").at(-1);
function requestedBoardRecords(
  reads: readonly string[],
  revision: string,
  doneFiles: readonly (string | undefined)[] = [doneRecord],
) {
  const records = boardRecordReadsAt(reads, revision);
  const paths = records.flatMap((query) => {
    const path = query.get("path");
    return path === null ? [] : [path];
  });
  expect(paths).toEqual(expect.arrayContaining([seedPath, planPath]));
  expect(
    records.filter((query) => query.get("agents") === "profiles"),
  ).toHaveLength(1);
  expect(
    records.filter((query) => query.get("done") === "catalog"),
  ).toHaveLength(1);
  expect(
    records.flatMap((query) =>
      query.get("done") === "bodies" ? query.getAll("file") : [],
    ),
  ).toEqual(doneFiles);
}

const boardCalls = (reads: readonly string[]) =>
  reads.filter((call) => /^(content|listing|ref) /.test(call));

test("a code-only commit preserves the Board’s planning facts across refresh, a second tab, and a dashboard restart", async ({
  page,
  github,
  dashboard,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const origin = await publishCommittedFileHistory(page, refreshHistory(), {
    repository,
    trunk: "A",
    afterGitHubStops,
  });
  const { A: revisionA, B: revisionB } = origin.revisions;
  const routed = (home: string) =>
    remoteBranchHead(gitHubRepositoryUrl(repository), "refs/heads/main", {
      cwd: home,
      env: { HOME: home },
      maxBuffer: 4096,
    });
  expect(await routed(dashboard.home)).toBe(revisionA);

  const reads = collectAuthenticatedReads(page);
  await page.goto("/");
  await expectSettledAt(page, revisionA);
  requestedBoardRecords(reads, revisionA);
  expect(boardCalls(readsBesideChecks(origin.requests))).toEqual([]);

  await test.step("the check finds B and the page preserves the planning facts while reading records at the new pin", async () => {
    const before = origin.requests.length;
    origin.moveTrunk(origin.published.B);
    expect(await routed(dashboard.home)).toBe(revisionB);
    await passTimeUntilChecked(page);
    await expectSettledAt(page, revisionB);
    const asked = readsBesideChecks(origin.requests.slice(before));
    requestedBoardRecords(reads, revisionB, []);
    await expect(parts(page).recentlyDone).toContainText(
      `Done record ${doneRecord} is unreadable`,
    );
    expect(asked).toEqual([]);
  });

  await test.step("a second tab shows the verified commit without a REST membership read", async () => {
    const before = origin.requests.length;
    const second = await page.context().newPage();
    const secondReads = collectAuthenticatedReads(second);
    await second.goto("/");
    await expectSettledAt(second, revisionB);
    requestedBoardRecords(secondReads, revisionB);
    expect(readsBesideChecks(origin.requests.slice(before))).toEqual([]);
    await second.close();
  });

  await test.step("a fresh machine reads B directly and needs no earlier commit to compare", async () => {
    const restarted = await startDashboardServer({
      mode: "preview",
      prebuilt: sharedDashboardBuild,
      github,
    });
    try {
      expect(await routed(restarted.home)).toBe(revisionB);
      const before = origin.requests.length;
      const beforeRestart = reads.length;
      await page.goto(restarted.baseURL);
      await expectSettledAt(page, revisionB);
      const asked = readsBesideChecks(origin.requests.slice(before));
      expect(asked).not.toContain("compare");
      expect(boardCalls(asked)).toEqual([]);
      requestedBoardRecords(reads.slice(beforeRestart), revisionB);
    } finally {
      await restarted.close();
    }
  });
});

test("one publication among hundreds updates Recently done in under 10 kB of Board responses", async ({
  page,
  afterGitHubStops,
}) => {
  const { history, story, kept, added } =
    await test.step("Given 200 published sessions", () =>
      sessionPublication(200));
  const origin =
    await test.step("And I am reading the Board on a wide screen", async () => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await pausePageClockAt(page, opened);
      return publishCommittedFileHistory(page, history, {
        repository,
        trunk: "listed",
        afterGitHubStops,
      });
    });
  const transfers = await test.step("When I open the Board", async () => {
    const received = boardTransfers(page);
    await page.goto("/");
    return received;
  });
  const before =
    await test.step("Then I see the existing session in the initial listing", async () => {
      await expectSettledAt(page, origin.revisions.listed);
      await expect(
        publishedSessionOnDoneStory(parts(page).recentlyDone, story, kept),
      ).toBeVisible();
      return transfers();
    });
  await test.step("And the full 200-session listing exceeds 10 kB", () => {
    expect(before.listing?.sessions).toHaveLength(200);
    expect(before.listingBytes).toBeGreaterThan(10_000);
  });
  await test.step("When one more session is published", async () => {
    origin.moveTrunk(origin.published.published);
    await passTimeUntilChecked(page);
    await expectSettledAt(page, origin.revisions.published);
  });
  await test.step("Then both sessions appear on the same Done card", async () => {
    const recent = parts(page).recentlyDone;
    await expect(
      publishedSessionOnDoneStory(recent, story, added),
    ).toBeVisible();
    await expect(
      publishedSessionOnDoneStory(recent, story, kept),
    ).toBeVisible();
  });
  const after =
    await test.step("And only the added session travels with the new order", async () => {
      const received = await transfers();
      expect(received.changed).toEqual([
        expect.objectContaining({ sessionId: added }),
      ]);
      return received;
    });
  await test.step("And the Board reuses its planning records at the new pin", () => {
    expect(after.listing).toMatchObject({
      count: 201,
      revision: origin.revisions.published,
    });
    expect(after.records.length).toBeGreaterThanOrEqual(5);
    expect(after.records).toEqual(
      after.records.map(() => ({
        revision: origin.revisions.published,
        base: expect.any(String),
      })),
    );
  });
  await test.step("And the refresh transfers less than 10 kB", async () => {
    await test.info().attach("Encoded Board JSON bytes", {
      contentType: "application/json",
      body: JSON.stringify({
        cold: before.bytes,
        fullListing: before.listingBytes,
        refresh: after.bytes,
        reads: after.reads,
      }),
    });
    expect(after.bytes).toBeLessThan(10_000);
  });
});
