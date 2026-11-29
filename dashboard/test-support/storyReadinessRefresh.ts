// Read and isolation observations for story readiness: a failed check's
// retention and recovery on reload, project-switch rejection of late held
// reads, and no re-read after settlement across a steady check interval.

import { expect, type Locator, type Page } from "@playwright/test";
import {
  expectSteadyPace,
  passTimeUntilAsked,
  passTimeUntilChecked,
} from "./autoRefreshJourney.ts";
import { planHref } from "./queuedPlanNavigation.ts";
import type { CommittedOrigin } from "./committedOrigin.ts";
import {
  chooseProject,
  expectMembership,
  shortRevision,
  parts,
} from "./dashboardPage.ts";
import { holdLaterTrunkTransfers } from "./laterTrunkTransfers.ts";
import {
  externalPlan,
  legacy,
  malformed,
  plannedBlocked,
  plannedReady,
  planless,
  type ReadinessRepo,
  unrefined,
} from "./storyReadinessFixture.ts";
import { reloadUntilRead } from "./pageRequestNotes.ts";
import { collectAuthenticatedReads } from "./support/historicalCreditReads.ts";
import {
  inspectedDetail,
  slicePlanLink,
  storyCard,
} from "./storyCardControls.ts";
import { expectBadges } from "./storyCardFacts.ts";

export async function expectFailedCheckKeepsPriorRevision(
  page: Page,
  problem: Locator,
  openDough: ReadinessRepo,
  origin: CommittedOrigin,
  taken: Locator,
  backlog: Locator,
) {
  const retainedRevision = openDough.revision;
  const restore = origin.disconnectGit();
  origin.requests.splice(0, origin.requests.length);

  await passTimeUntilChecked(page, 502);
  await expect(problem).toContainText("Published work could not be read");
  await expect(problem).toContainText("earlier snapshot");
  // Failed check: status names no revision; Board links prove the retained one.

  const readyCard = storyCard(taken, plannedReady.title);
  const blockedCard = storyCard(backlog, plannedBlocked.title);
  await expectBadges(readyCard, { shown: ["Slice planned"] });
  await expectBadges(blockedCard, { shown: ["Readiness unavailable"] });
  // The retained snapshot's links stay pinned to it in each story's detail.
  // Its detail may still be open from earlier; several can be open at once.
  await inspectedDetail(readyCard);
  await expect(
    readyCard.locator(`a[href*="/blob/${retainedRevision}/"]`).first(),
  ).toBeVisible();

  await inspectedDetail(blockedCard);
  await expect(slicePlanLink(blockedCard)).toHaveAttribute(
    "href",
    planHref("terryyin/open-dough", retainedRevision),
  );

  restore();
  const reads = collectAuthenticatedReads(page);
  await reloadUntilRead(page);
  await expect(problem).toHaveCount(0);
  await expect(parts(page).readRevision).toContainText(
    shortRevision(retainedRevision),
  );
  expect(
    reads.some(
      (url) => new URL(url).searchParams.get("source") === "open-dough",
    ),
  ).toBe(true);
}

export async function expectProjectSwitchRejectsLateHeldRead(
  page: Page,
  home: string,
  openDough: ReadinessRepo,
  doughnut: ReadinessRepo,
) {
  await chooseProject(page, "Open Dough");
  await expectMembership(page, {
    taken: [plannedReady.title],
    backlog: [unrefined.title, plannedBlocked.title],
  });
  await expect(parts(page).readRevision).toContainText(
    shortRevision(openDough.revision),
  );

  const transfer = holdLaterTrunkTransfers(home, "terryyin/open-dough");
  try {
    await page.reload();
    await transfer.untilHeld();
    await expect(parts(page).reading).toBeVisible();

    await chooseProject(page, "Doughnut");
    await expectMembership(page, {
      taken: [],
      backlog: [
        planless.title,
        legacy.title,
        malformed.title,
        externalPlan.title,
      ],
    });
    const { backlog, readRevision } = parts(page);
    await expect(readRevision).toContainText(shortRevision(doughnut.revision));

    transfer.release();
    await expect(readRevision).toContainText(shortRevision(doughnut.revision));
    await expect(page.getByText(plannedReady.title)).toHaveCount(0);
    await expect(storyCard(backlog, planless.title)).toBeVisible();
  } finally {
    transfer.release();
  }
}

// With the page clock paused since the page opened, lets page time pass the
// steady check interval until the selected project's revision check is asked
// and answered, then until the next check is asked. Checks wait for any read
// to settle, so a read that settlement, a retry, or the unchanged answer
// started would already be among what these origins observed.
export async function expectNoRereadAfterSettlement(page: Page) {
  const reads = collectAuthenticatedReads(page);
  await passTimeUntilChecked(page);
  const passed = await passTimeUntilAsked(page);
  expect(reads.filter((url) => new URL(url).searchParams.has("path"))).toEqual(
    [],
  );
  expectSteadyPace(passed);
}
