// Reloading, returning, and reopening a Board request the admitted records
// at the verified trunk and recorded story-branch head. Reopening the same
// publication reuses history enrichment; a new trunk can supply a previously
// missing record without changing the story branch’s progress.

import type { Page } from "@playwright/test";
import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";
import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  shortRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  boardPathsAt,
  boardRecordReadsAt,
} from "../../dashboard/test-support/boardRecordReadNotes.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import { readsBesideChecks } from "../../dashboard/test-support/originObservation.ts";
import { projectTab } from "../../dashboard/test-support/projectChoice.ts";
import {
  canonicalRecord,
  inspectedDetail,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  sliceBar,
  sliceProgress,
} from "../../dashboard/test-support/storyCardFacts.ts";
import {
  doughnutBacklog,
  doughnutRecords,
  doughnutRepository,
  doughnutSharedTitle,
} from "../../dashboard/test-support/doughnutProject.ts";
import {
  backlogPath,
  branch,
  missingSeedPath,
  opened,
  planPath,
  queuedAgainTitle,
  queuedTitle,
  repository,
  reopenedHistory,
  reopenedChange,
  seedPath,
  takenTitle,
} from "../../dashboard/test-support/reopenedProject.ts";

function expectRequestedRecords(
  reads: readonly string[],
  revision: string,
  branchHead: string,
  seeds = [seedPath, missingSeedPath],
) {
  const atPin = boardRecordReadsAt(reads, revision);
  expect(
    boardPathsAt(reads, revision)
      .filter((path) => path.startsWith(".planning/seeds/"))
      .toSorted(),
  ).toEqual(seeds.toSorted());
  expect(
    atPin.some(
      (query) =>
        query.get("path") === planPath &&
        query.get("branch") === branch &&
        query.get("head") === branchHead,
    ),
  ).toBe(true);
}

function missingSeedResponseAt(page: Page, revision: string) {
  return page.waitForResponse((response) => {
    const { pathname, searchParams } = new URL(response.url());
    return (
      pathname === authenticatedReadEndpoint &&
      searchParams.get("source") === "open-dough" &&
      searchParams.get("revision") === revision &&
      searchParams.get("path") === missingSeedPath
    );
  });
}

// The page once the project's membership and every fact its cards wait on are
// read: with every read answered, no card says it is still reading any of
// them, and the Taken card shows what they answered.
async function expectSettled(
  page: Page,
  { revision, queued }: { revision: string; queued: string },
) {
  const { taken, readRevision } = parts(page);
  await expectSettledPage(page, { taken: [takenTitle], backlog: [queued] });
  await expect(page.getByText("Reading plan slices…")).toHaveCount(0);
  await expect(page.getByText("Reading current slice time…")).toHaveCount(0);
  await expect(readRevision).toContainText(shortRevision(revision));
  const card = storyCard(taken, takenTitle);
  const progress = sliceProgress(card);
  await expect(progress).toContainText("From story branch; not in trunk.");
  await expect(
    sliceBar(progress, "6 of 8 slices recorded complete"),
  ).toBeVisible();
  await expect(progress).toContainText("Current slice started 7 min ago");
  await expect(card).toContainText("Akiho");
  await untilPageReadsAnswered(page);
}

// The canonical record link a card's detail gives.
async function canonicalLinkOf(page: Page, title: string) {
  return canonicalRecord(
    await inspectedDetail(storyCard(parts(page).board, title)),
  );
}

test("reopening a project preserves its admitted records and branch progress at the same pin, and a new trunk supplies the previously missing record", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const origin = await publishCommittedFileHistory(page, reopenedHistory, {
    repository,
    trunk: "A",
    branches: { [branch]: "head" },
    afterGitHubStops,
  });
  const { A: revisionA, B: revisionB, head: branchHead } = origin.revisions;
  const {
    revisions: { published: revisionDoughnut },
  } = await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", {
        backlog: null,
        files: { [backlogPath]: doughnutBacklog, ...doughnutRecords },
      })
      .please(),
    { repository: doughnutRepository, trunk: "published", afterGitHubStops },
  );
  const routed = (ref = "main") =>
    remoteBranchHead(gitHubRepositoryUrl(repository), `refs/heads/${ref}`, {
      cwd: dashboard.home,
      env: { HOME: dashboard.home },
      maxBuffer: 4096,
    });
  expect(await routed()).toBe(revisionA);
  expect(await routed(branch)).toBe(branchHead);
  const { readRevision } = parts(page);

  const reads = collectAuthenticatedReads(page);
  const missing = missingSeedResponseAt(page, revisionA);
  await page.goto("/");
  await expectSettled(page, { revision: revisionA, queued: queuedTitle });
  expectRequestedRecords(reads, revisionA, branchHead);
  expect(
    reads
      .map((url) => new URL(url).searchParams)
      .some(
        (query) =>
          query.get("committed") === "last" &&
          query.get("path") === planPath &&
          query.get("revision") === revisionA &&
          query.get("branch") === branch &&
          query.get("head") === branchHead,
      ),
  ).toBe(true);
  expect((await missing).status()).toBe(404);
  expect(readsBesideChecks(origin.requests)).toContain(`commit ${revisionA}`);
  expect(
    origin.requests.filter(
      ({ request }) => request.kind === "commit-list" && request.path !== "",
    ),
  ).toEqual([]);

  await test.step("a reload shows the same facts at the same trunk and branch pins, with retained enrichment", async () => {
    const before = origin.requests.length;
    const beforeReload = reads.length;
    await page.reload();
    await expectSettled(page, { revision: revisionA, queued: queuedTitle });
    expectRequestedRecords(reads.slice(beforeReload), revisionA, branchHead);
    expect(readsBesideChecks(origin.requests.slice(before))).toEqual([]);
    await expect(await canonicalLinkOf(page, takenTitle)).toHaveAttribute(
      "href",
      `https://github.com/${repository}/blob/${revisionA}/${seedPath}#on-branch`,
    );
  });

  await test.step("returning from another project asks for the records at the same pins", async () => {
    await projectTab(page, "Doughnut").check();
    await expectSettledPage(page, {
      taken: [],
      backlog: [doughnutSharedTitle],
    });
    await expect(readRevision).toContainText(shortRevision(revisionDoughnut));
    const before = origin.requests.length;
    const beforeReturn = reads.length;
    await projectTab(page, "Open Dough").check();
    await expectSettled(page, { revision: revisionA, queued: queuedTitle });
    expectRequestedRecords(reads.slice(beforeReturn), revisionA, branchHead, [
      missingSeedPath,
    ]);
    expect(readsBesideChecks(origin.requests.slice(before))).toEqual([]);
  });

  await test.step("after a new commit publishes the missing record, a reload shows the new membership and canonical link", async () => {
    origin.moveTrunk(origin.published.B, [
      { ...reopenedChange, sha: revisionB },
    ]);
    expect(await routed()).toBe(revisionB);
    const before = origin.requests.length;
    const beforeReload = reads.length;
    const available = missingSeedResponseAt(page, revisionB);
    await page.reload();
    await expectSettled(page, {
      revision: revisionB,
      queued: queuedAgainTitle,
    });
    await expect(page.locator("body")).not.toContainText(queuedTitle);
    await expect(page.locator("body")).not.toContainText(
      shortRevision(revisionA),
    );
    const asked = readsBesideChecks(origin.requests.slice(before));
    expect(asked).toEqual([]);
    expect((await available).status()).toBe(200);
    expectRequestedRecords(reads.slice(beforeReload), revisionB, branchHead);
    expect(boardPathsAt(reads.slice(beforeReload), revisionA)).toEqual([]);
    await expect(await canonicalLinkOf(page, queuedAgainTitle)).toHaveAttribute(
      "href",
      `https://github.com/${repository}/blob/${revisionB}/${missingSeedPath}#missing`,
    );
  });
});
