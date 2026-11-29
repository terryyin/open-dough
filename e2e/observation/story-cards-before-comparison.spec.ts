// A new trunk’s membership arrives before its pinned preparation records.
// Settled cards retain their facts while the new seed is still being read.
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import type { Page } from "@playwright/test";
import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  shortRevision,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { boardPathsAt } from "../../dashboard/test-support/boardRecordReadNotes.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import { readsBesideChecks } from "../../dashboard/test-support/originObservation.ts";
import { passTimeUntilChecked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  addedTitle,
  backlogPath,
  expectSettledAt,
  opened,
  productCodeChange,
  refreshHistory,
  refreshDetails,
  queuedTitle,
  repository,
  seedPath,
  takenTitle,
} from "../../dashboard/test-support/unchangedRecordsRefresh.ts";

// Membership at B settles while the seed is still being read. Existing
// cards keep their facts while a newly queued card shows pending preparation.
async function expectCardsBeforeDetailsAt(
  page: Page,
  revision: string,
  titles: { readonly taken: string[]; readonly backlog: string[] },
  reading: readonly string[] = [],
) {
  await expect(parts(page).readRevision).toContainText(shortRevision(revision));
  await expectMembership(page, titles);
  const cards = parts(page).board.locator("[data-story-card]");
  await expect(
    cards.filter({ hasText: "Reading preparation…" }).locator("fieldset > h3"),
  ).toHaveText([...reading]);
}

const routedTrunk = (home: string) =>
  remoteBranchHead(gitHubRepositoryUrl(repository), "refs/heads/main", {
    cwd: home,
    env: { HOME: home },
    maxBuffer: 4096,
  });

const releases: (() => void)[] = [];
test.afterEach(() => {
  for (const release of releases.splice(0)) release();
});

const holdSeedAt = (page: Page, revision: string) =>
  holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("source") === "open-dough" &&
      query.get("revision") === revision &&
      query.get("path") === seedPath &&
      !query.has("committed"),
    releases,
  );

test("B’s cards keep A’s facts while their seed is read at the new pin, then settle at B", async ({
  page,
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
  expect(await routedTrunk(dashboard.home)).toBe(revisionA);
  const reads = collectAuthenticatedReads(page);
  await page.goto("/");
  await expectSettledAt(page, revisionA);

  const before = origin.requests.length;
  const { held, release } = await holdSeedAt(page, revisionB);
  origin.moveTrunk(origin.published.B, [
    { ...productCodeChange, sha: revisionB },
  ]);
  expect(await routedTrunk(dashboard.home)).toBe(revisionB);
  await passTimeUntilChecked(page);
  await expectCardsBeforeDetailsAt(page, revisionB, {
    taken: [takenTitle],
    backlog: [queuedTitle],
  });

  await expect.poll(held).toBe(1);
  expect(
    boardPathsAt(reads, revisionB).filter((path) => path === seedPath),
  ).toEqual([seedPath]);
  release();
  await expectSettledAt(page, revisionB);
  const asked = readsBesideChecks(origin.requests.slice(before));
  expect(asked.filter((call) => /^(content|listing|ref) /.test(call))).toEqual(
    [],
  );
  expect(asked.filter((call) => call.startsWith("commit "))).toEqual([
    `commit ${revisionB}`,
  ]);
});

test("B’s changed backlog shows new membership while the new card’s seed is still being read", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const origin = await publishCommittedFileHistory(page, refreshHistory(true), {
    repository,
    trunk: "A",
    details: refreshDetails,
    afterGitHubStops,
  });
  const { A: revisionA, B: revisionB } = origin.revisions;
  expect(await routedTrunk(dashboard.home)).toBe(revisionA);
  const reads = collectAuthenticatedReads(page);
  await page.goto("/");
  await expectSettledAt(page, revisionA);

  const before = origin.requests.length;
  const { held, release } = await holdSeedAt(page, revisionB);
  origin.moveTrunk(origin.published.B, [
    {
      ...productCodeChange,
      sha: revisionB,
      files: [
        { filename: backlogPath, status: "modified" },
        { filename: seedPath, status: "modified" },
      ],
    },
  ]);
  expect(await routedTrunk(dashboard.home)).toBe(revisionB);
  await passTimeUntilChecked(page);
  await expectCardsBeforeDetailsAt(
    page,
    revisionB,
    { taken: [takenTitle], backlog: [queuedTitle, addedTitle] },
    [addedTitle],
  );

  await expect.poll(held).toBe(1);
  expect(
    boardPathsAt(reads, revisionB).filter((path) => path === seedPath),
  ).toEqual([seedPath]);
  release();
  await expectSettledAt(page, revisionB, [queuedTitle, addedTitle]);
  const asked = readsBesideChecks(origin.requests.slice(before));
  expect(asked.filter((call) => /^(content|listing|ref) /.test(call))).toEqual(
    [],
  );
  expect(
    boardPathsAt(reads, revisionB).filter((path) => path === seedPath),
  ).toEqual([seedPath]);
});
