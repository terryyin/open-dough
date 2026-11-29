// A code-only trunk publication keeps the displayed planning facts. The
// Board requests their next pin through the authenticated boundary, while
// GitHub supplies only the remaining history evidence.

import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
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
  donePath,
  expectSettledAt,
  opened,
  planPath,
  productCodeChange,
  refreshHistory,
  refreshDetails,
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
    details: refreshDetails,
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
    origin.moveTrunk(origin.published.B, [
      { ...productCodeChange, sha: revisionB },
    ]);
    expect(await routed(dashboard.home)).toBe(revisionB);
    await passTimeUntilChecked(page);
    await expectSettledAt(page, revisionB);
    const asked = readsBesideChecks(origin.requests.slice(before));
    expect(
      origin.requests
        .slice(before)
        .flatMap(({ request }) =>
          request.kind === "compare"
            ? [`${request.base}...${request.head}`]
            : [],
        ),
    ).toEqual([`${revisionA}...${revisionB}`]);
    expect(asked.filter((call) => call.startsWith("commit "))).toEqual([
      `commit ${revisionB}`,
    ]);
    requestedBoardRecords(reads, revisionB, []);
    await expect(parts(page).recentlyDone).toContainText(
      `Done record ${doneRecord} is unreadable`,
    );
    expect(boardCalls(asked)).toEqual([]);
    // The card keeps its credited human and slice clock without listing the
    // profile's history or asking the plan's last commit time again.
    expect(asked.filter((call) => call.startsWith("commit-list "))).toEqual([]);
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
