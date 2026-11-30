import type { Page } from "@playwright/test";
import { holdLaterTrunkTransfers } from "../../dashboard/test-support/laterTrunkTransfers.ts";
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { projectTab } from "../../dashboard/test-support/projectChoice.ts";
import {
  expectMembership,
  expectSettledPage,
  parts,
  shortRevision,
} from "../../dashboard/test-support/dashboardPage.ts";
import { doughnutSharedTitle } from "../../dashboard/test-support/doughnutProject.ts";
import { restMembershipReads } from "../../dashboard/test-support/originObservation.ts";
import {
  isCheck,
  passCheckPace,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { setPageVisibility } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { defaultRepository as repository } from "../../dashboard/test-support/publishedOrigin.ts";
import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";
import { readsProfileAddition } from "../../dashboard/test-support/support/sharedAllocationReads.ts";
import {
  askedOfOpenDough,
  expectGoalShown,
  openedTogether,
  takenProfile,
  titles,
} from "./sharedObserverOpen.ts";

// A rejected marker after each read confirms both tabs wait at the boundary.
async function waitingTogether(tabs: Page[], sent: Promise<unknown>[]) {
  await Promise.all(sent);
  for (const tab of tabs) {
    const status = await tab.evaluate(
      (url) => fetch(url).then((response) => response.status),
      `${authenticatedReadEndpoint}?source=open-dough&revision=main`,
    );
    expect(status).toBe(400);
  }
}

// The allocation's provider request is shared even while both tabs await it.
async function askedOnce(page: Page, addingSha: string) {
  const allocation = `commit ${addingSha}`;
  await expect
    .poll(() => askedOfOpenDough(page).filter((read) => read === allocation))
    .toEqual([allocation]);
  const asked = askedOfOpenDough(page);
  expect(asked).toEqual([...new Set(asked)]);
  expect(restMembershipReads(asked)).toEqual([]);
}

async function waitingForAllocation(
  opened: Awaited<ReturnType<typeof openedTogether>>,
  page: Page,
) {
  const { other, origin, releaseGit } = opened;
  const tabs = [page, other];
  const pinnedAddition = readsProfileAddition(origin.revisions.A, takenProfile);
  const sent = tabs.map((tab) =>
    tab.waitForRequest((request) => {
      const url = new URL(request.url());
      return (
        url.pathname === authenticatedReadEndpoint &&
        pinnedAddition(url.searchParams)
      );
    }),
  );
  await releaseGit();
  await waitingTogether(tabs, sent);
  await askedOnce(page, origin.revisions.A);
}

async function showsProbedCommit(page: Page, revision: string) {
  await expect(parts(page).readRevision).toContainText(shortRevision(revision));
}

test("two tabs opening one project share the verified trunk and Take lookup, and both show its facts", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const opened = await openedTogether(page, dashboard.home, afterGitHubStops);
  const { other, origin, releaseAllocation, releaseGitIfHeld } = opened;
  try {
    await waitingForAllocation(opened, page);
    releaseAllocation();
    await expectGoalShown(page);
    await expectGoalShown(other);
    await showsProbedCommit(page, origin.revisions.A);
    await showsProbedCommit(other, origin.revisions.A);
    await askedOnce(page, origin.revisions.A);
  } finally {
    await releaseGitIfHeld();
    releaseAllocation();
  }
});

test("a tab closed before the Take lookup is answered leaves the other tab's read to finish", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const opened = await openedTogether(page, dashboard.home, afterGitHubStops);
  const { other, origin, releaseAllocation, releaseGitIfHeld } = opened;
  try {
    await waitingForAllocation(opened, page);
    await other.close();
    releaseAllocation();
    await expectGoalShown(page);
    await showsProbedCommit(page, origin.revisions.A);
    await askedOnce(page, origin.revisions.A);
    await expect(parts(page).problem).toHaveCount(0);
  } finally {
    await releaseGitIfHeld();
    releaseAllocation();
  }
});

test("a tab switched to another project before the Take lookup is answered leaves the other tab's read to finish", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const opened = await openedTogether(page, dashboard.home, afterGitHubStops);
  const { other, origin, releaseAllocation, releaseGitIfHeld } = opened;
  try {
    await waitingForAllocation(opened, page);
    await projectTab(other, "Doughnut").check();
    await expectMembership(other, {
      taken: [],
      backlog: [doughnutSharedTitle],
    });
    releaseAllocation();
    await expectGoalShown(page);
    await showsProbedCommit(page, origin.revisions.A);
    await askedOnce(page, origin.revisions.A);
    await expect(parts(page).problem).toHaveCount(0);
    await expectMembership(other, {
      taken: [],
      backlog: [doughnutSharedTitle],
    });
  } finally {
    await releaseGitIfHeld();
    releaseAllocation();
  }
});

test("revision checks from two tabs share one Git observation when one tab is hidden", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const { other, origin, releaseAllocation, releaseGit } = await openedTogether(
    page,
    dashboard.home,
    afterGitHubStops,
  );
  await releaseGit();
  const { A, B } = origin.revisions;
  const routedTrunk = () =>
    remoteBranchHead(gitHubRepositoryUrl(repository), "refs/heads/main", {
      cwd: dashboard.home,
      env: { HOME: dashboard.home },
      maxBuffer: 4096,
    });
  expect(await routedTrunk()).toBe(A);
  releaseAllocation();
  await expectSettledPage(page, titles);
  await expectSettledPage(other, titles);
  const transfer = holdLaterTrunkTransfers(dashboard.home, repository);
  origin.moveTrunk(origin.at("B"));
  expect(await routedTrunk()).toBe(B);
  const tabs = [page, other];
  const checks = tabs.map((tab) =>
    tab.waitForRequest((request) => isCheck(request.url())),
  );
  try {
    await passCheckPace(page);
    await waitingTogether(tabs, checks);
    await transfer.untilHeld();
    expect(transfer.held()).toBe(1);
    const answered = page.waitForResponse((response) =>
      isCheck(response.url()),
    );
    await setPageVisibility(other, "hidden");
    transfer.release();
    const response = await answered;
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ changed: true, revision: B });
    await expectSettledPage(page, titles);
    expect(transfer.held()).toBe(2);
    expect(restMembershipReads(askedOfOpenDough(page))).toEqual([]);
    await expect(parts(page).readRevision).toContainText(shortRevision(B));
    await expect(parts(page).problem).toHaveCount(0);
  } finally {
    transfer.release();
  }
});
