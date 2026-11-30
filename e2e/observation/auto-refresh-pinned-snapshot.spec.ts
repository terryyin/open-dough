// A refresh reads one snapshot whole: when `main` moves again while the
// records of a newly found revision are still being read, the page settles on
// that revision alone, and the next check finds the newer one. The Board reads
// a routed Git origin; a held record read keeps the first refresh underway.

import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  shortRevision,
  expectMembership,
  expectSettledPage,
  expectWholeSnapshot,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  openSettledAtA,
  passTimeUntilChecked,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  holdRefreshRecord,
  releaseRefreshReads,
} from "../../dashboard/test-support/refreshReadHolds.ts";
import { observeRefreshRecordRequests } from "../../dashboard/test-support/refreshRecordRequests.ts";
import {
  inspectDashboardStory,
  titlesOfB,
} from "../../dashboard/test-support/refreshJourney.ts";
import { untilPageRequestsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";

test.afterEach(({ page }) => {
  releaseRefreshReads(page);
});

test("auto refresh: main moving again while B's records are read leaves one snapshot pinned to B, and the next check finds C", async ({
  page,
  afterGitHubStops,
  dashboard,
}) => {
  const originMain = () =>
    remoteBranchHead(
      gitHubRepositoryUrl(defaultRepository),
      "refs/heads/main",
      {
        cwd: dashboard.home,
        env: { HOME: dashboard.home },
        maxBuffer: 4096,
      },
    );
  const records = observeRefreshRecordRequests(page);
  const origin = await openSettledAtA(page, afterGitHubStops);
  const { A: revisionA, B: revisionB, C: revisionC } = origin.revisions;
  expect(await originMain()).toBe(revisionA);
  const { problem, readRevision } = parts(page);
  await inspectDashboardStory(page);
  const beforeB = records.mark();
  origin.advanceTo("B");
  const heldRecord = ".planning/seeds/SEED-021-progress.md";
  const waiting = await holdRefreshRecord(page, revisionB, heldRecord);
  expect(await originMain()).toBe(revisionB);

  await passTimeUntilChecked(page);
  await expect.poll(waiting.held).toBe(1);
  origin.advanceTo("C");
  expect(await originMain()).toBe(revisionC);
  waiting.release();

  await test.step("B's membership, detail, and evidence are all B's", async () => {
    await expectSettledPage(page, titlesOfB);
    await expectWholeSnapshot(
      page,
      { revision: revisionB, titles: titlesOfB },
      [revisionA, revisionC],
    );
    await expect(problem).toHaveCount(0);
    const reads = records.since(beforeB);
    expect(reads.length).toBeGreaterThan(1);
    expect(reads.every((read) => read.endsWith(`?revision=${revisionB}`))).toBe(
      true,
    );
    await untilPageRequestsAnswered(page);
  });

  await test.step("the next check finds C and reads it whole", async () => {
    const beforeC = records.mark();
    expect(await passTimeUntilChecked(page)).toBeLessThanOrEqual(15_250);
    await expectMembership(page, {
      taken: [],
      backlog: ["Publish shared backlog claims"],
    });
    await expect(readRevision).toContainText(shortRevision(revisionC));
    await untilPageRequestsAnswered(page);
    const reads = records.since(beforeC);
    expect(reads).not.toHaveLength(0);
    expect(reads.every((read) => read.endsWith(`?revision=${revisionC}`))).toBe(
      true,
    );
  });
});
