// Independent fact callbacks belong to one selected observation. Held Board
// requests still use the built preview and its real published origin.

import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  expectNextProjectCheck,
  passTimeUntilChecked,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  doughnutSharedGoal,
  doughnutSharedTitle,
} from "../../dashboard/test-support/doughnutProject.ts";
import { selectSettledDoughnut } from "../../dashboard/test-support/doughnutJourney.ts";
import {
  opened,
  repository,
} from "../../dashboard/test-support/sliceClockRecords.ts";
import { publishFactsOrigin } from "../../dashboard/test-support/publishedFactsIsolation.ts";
import {
  expectCurrentFacts,
  expectCurrentRoster,
  factStoryCards,
  expectHeldGroups,
  expectNoEarlierAssignments,
  expectNoEarlierFacts,
  expectOnlyProjectAsked,
  focusCanonical,
} from "../../dashboard/test-support/publishedFactsIsolationAssertions.ts";
import {
  expectOnlyDoughnut,
  expectPublishedReadState,
  openHeldPublication,
  publishedReadState,
} from "../../dashboard/test-support/publishedFactsIsolationJourney.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { projectTab } from "../../dashboard/test-support/projectChoice.ts";
import { collectAuthenticatedReads } from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { releaseHeldFactGroupAnswers } from "../../dashboard/test-support/support/heldFactGroupAnswers.ts";
import { watchPageErrors } from "../../dashboard/test-support/pageErrors.ts";
import {
  canonicalRecord,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { preparationFacts } from "../../dashboard/test-support/storyCardFacts.ts";

test.afterEach(({ page }) => {
  releaseHeldFactGroupAnswers(page);
});

const pendingB = ["preparation", "done"] as const;

test("new membership and fast B assignments replace a complete A's, while B's held preparation keeps A's facts for the same story until B answers it", async ({
  page,
  afterGitHubStops,
  dashboard,
}) => {
  const errors = watchPageErrors(page);
  const reads = collectAuthenticatedReads(page);
  await pausePageClockAt(page, opened);
  const origin = await publishFactsOrigin(page, afterGitHubStops);
  const { A: factsA, B: factsB } = origin.facts;
  const routedTrunk = () =>
    remoteBranchHead(gitHubRepositoryUrl(repository), "refs/heads/main", {
      cwd: dashboard.home,
      env: { HOME: dashboard.home },
      maxBuffer: 4096,
    });
  await origin.push("A");
  expect(await routedTrunk()).toBe(factsA.revision);
  await page.goto("/");
  await expectMembership(page, factsA.membership);
  const link = await focusCanonical(page, factsA);
  await expectCurrentFacts(page, factsA);
  // Published status follows membership. The two credited humans and the
  // clock establish that A's remaining independent detail has really read.
  const cardsA = factStoryCards(page, factsA);
  await expect(credit(cardsA.taken).owner).toContainText("Fixture Committer");
  await expect(credit(cardsA.queued).preparing).toContainText(
    "Fixture Committer",
  );
  await expect(cardsA.taken).toContainText("Current slice started 5 min ago");
  const beforeB = reads.length;
  const current = await origin.push("B", pendingB);
  expect(await routedTrunk()).toBe(factsB.revision);
  await passTimeUntilChecked(page);
  await expectMembership(page, factsB.membership);
  await expectHeldGroups(current, pendingB);

  await test.step("B's available assignments and roster are usable while A's details B has not answered stay", async () => {
    await expectCurrentFacts(page, factsB, pendingB, factsA);
    await expectNoEarlierAssignments(page, factsA);
    await expect(parts(page).recentlyDone).not.toContainText(factsA.doneTitle);
    await expect(link).toBeFocused();
    await expectCurrentRoster(page, factsB);
    await focusCanonical(page, factsB);
  });
  await test.step("B's held groups replace A's with only B facts and retain the current inspection and focus", async () => {
    current.release("done");
    await expectCurrentFacts(page, factsB, ["preparation"], factsA);
    await expectNoEarlierAssignments(page, factsA);
    await expect(link).toBeFocused();
    current.release("preparation");
    await expectCurrentFacts(page, factsB);
    await expectNoEarlierFacts(page, factsA);
    await expect(link).toBeFocused();
  });
  await expectNextProjectCheck(page, "open-dough", factsB.revision);
  expectOnlyProjectAsked(reads, beforeB, "open-dough", factsB.revision);
  expect(errors).toEqual([]);
});

test("the settled alternate project finishes its independent reads before a return checkpoint starts", async ({
  page,
  afterGitHubStops,
}) => {
  await openHeldPublication(page, afterGitHubStops);
  let profilesRead = false;
  let doneRead = false;
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.searchParams.get("source") !== "doughnut" || !response.ok()) return;
    if (url.searchParams.get("agents") === "profiles") profilesRead = true;
    if (url.searchParams.get("done") === "catalog") doneRead = true;
  });
  // Independent profile work can finish after everything else the reader
  // sees. Hold only its local request dispatch until Doughnut's card shows
  // its preparation and the reader's keyboard is on its canonical link; the
  // preview still reads the profile files at their local Git pin.
  await page.route(
    /__authenticated-read\?source=doughnut&.*agents=profiles$/,
    async (route) => {
      const card = storyCard(parts(page).backlog, doughnutSharedTitle);
      await expect(preparationFacts(card)).toBeVisible();
      await expect(preparationFacts(card)).not.toHaveText(
        "Reading preparation…",
      );
      await expect(canonicalRecord(card)).toBeFocused();
      await route.continue();
    },
  );
  await selectSettledDoughnut(page);
  expect({ profilesRead, doneRead }).toEqual({
    profilesRead: true,
    doneRead: true,
  });
});

for (const outcome of ["success", "failure"] as const) {
  test(`switching projects abandons every unfinished fact group, including its late ${outcome}`, async ({
    page,
    afterGitHubStops,
  }) => {
    const errors = watchPageErrors(page);
    const reads = collectAuthenticatedReads(page);
    const { origin, abandoned } = await openHeldPublication(
      page,
      afterGitHubStops,
    );
    const { A: factsA } = origin.facts;
    const atSwitch = reads.length;
    const shown = await selectSettledDoughnut(page);
    const saved = await publishedReadState(page);
    await expectOnlyDoughnut(page, shown, factsA, saved);
    abandoned.releaseAll(outcome);
    // The late answers leave the newly selected Board and its facts intact.
    await expectOnlyDoughnut(page, shown, factsA, saved);
    await expectNextProjectCheck(page, "doughnut", shown.revision);
    expectOnlyProjectAsked(reads, atSwitch, "doughnut", shown.revision);
    await expectOnlyDoughnut(page, shown, factsA, saved);
    expect(errors).toEqual([]);
  });

  test(`returning reads partial B afresh while the same project's abandoned A still owes a ${outcome}`, async ({
    page,
    afterGitHubStops,
  }) => {
    const errors = watchPageErrors(page);
    const reads = collectAuthenticatedReads(page);
    const { origin, abandoned } = await openHeldPublication(
      page,
      afterGitHubStops,
    );
    const { A: factsA, B: factsB } = origin.facts;
    const shown = await selectSettledDoughnut(page);
    const current = await origin.push("B", pendingB);
    const atReturn = reads.length;
    await projectTab(page, "Open Dough").check();
    await expectMembership(page, factsB.membership);
    await expectHeldGroups(current, pendingB);
    const link = await focusCanonical(page, factsB);
    await expectCurrentFacts(page, factsB, pendingB);
    await expectNoEarlierFacts(page, factsA);
    const saved = await publishedReadState(page);

    await test.step(`A's late ${outcome} cannot change B's partial facts, status, source, or focus`, async () => {
      abandoned.releaseAll(outcome);
      await expectCurrentFacts(page, factsB, pendingB);
      await expectNoEarlierFacts(page, factsA);
      await expectPublishedReadState(page, saved);
      await expect(link).toBeFocused();
      await expect(projectTab(page, "Open Dough")).toBeChecked();
      await expect(parts(page).board).not.toContainText(doughnutSharedGoal);
      await expect(
        parts(page).board.locator(`a[href*="${shown.revision}"]`),
      ).toHaveCount(0);
    });
    await test.step("B's later real reads finish the same current observation", async () => {
      current.release("done");
      await expectCurrentFacts(page, factsB, ["preparation"]);
      await expect(link).toBeFocused();
      current.release("preparation");
      await expectCurrentFacts(page, factsB);
      await expectNoEarlierFacts(page, factsA);
      await expectPublishedReadState(page, saved);
      await expect(link).toBeFocused();
    });
    await expectNextProjectCheck(page, "open-dough", factsB.revision);
    expectOnlyProjectAsked(reads, atReturn, "open-dough", factsB.revision);
    await expectCurrentFacts(page, factsB);
    await expect(link).toBeFocused();
    expect(errors).toEqual([]);
  });
}
