// Project selections and the reader's context in the observation-isolation
// journey. Raw publications and rendered-fact checks have their own owners.

import type { Page } from "@playwright/test";
import { expect, pausePageClockAt } from "./dashboardTest.ts";
import { expectMembership, shortRevision, parts } from "./dashboardPage.ts";
import {
  doughnutRepository,
  doughnutSharedGoal,
  doughnutSharedTitle,
} from "./doughnutProject.ts";
import { selectSettledDoughnut } from "./doughnutJourney.ts";
import { projectTab } from "./projectChoice.ts";
import { opened } from "./sliceClockRecords.ts";
import {
  groups,
  publishFactsOrigin,
  type PublishedFacts,
} from "./publishedFactsIsolation.ts";
import {
  expectHeldGroups,
  expectNoEarlierFacts,
} from "./publishedFactsIsolationAssertions.ts";
import { storyHideDetail } from "./storyCardControls.ts";

export async function openHeldPublication(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  await pausePageClockAt(page, opened);
  const origin = await publishFactsOrigin(page, afterGitHubStops);
  const facts = origin.facts.A;
  const abandoned = await origin.push("A", groups);
  await page.goto("/");
  await expectMembership(page, facts.membership);
  await expectHeldGroups(abandoned, groups);
  return { origin, abandoned };
}

export async function publishedReadState(page: Page) {
  return {
    status: await parts(page).status.textContent(),
    retrieved: await parts(page).retrievedAt.getAttribute("datetime"),
  };
}

export async function expectPublishedReadState(
  page: Page,
  saved: Awaited<ReturnType<typeof publishedReadState>>,
) {
  await expect(parts(page).status).toHaveText(saved.status ?? "");
  await expect(parts(page).retrievedAt).toHaveAttribute(
    "datetime",
    saved.retrieved ?? "",
  );
  await expect(parts(page).problem).toHaveCount(0);
  await expect(parts(page).notice).toBeEmpty();
}

export async function expectOnlyDoughnut(
  page: Page,
  shown: Awaited<ReturnType<typeof selectSettledDoughnut>>,
  earlier: PublishedFacts,
  saved: Awaited<ReturnType<typeof publishedReadState>>,
) {
  await expectMembership(page, { taken: [], backlog: [doughnutSharedTitle] });
  await expect(projectTab(page, "Doughnut")).toBeChecked();
  await expect(parts(page).readRevision).toContainText(
    shortRevision(shown.revision),
  );
  await expect(shown.card).toContainText(doughnutSharedGoal);
  await expect(await storyHideDetail(shown.card)).toBeVisible();
  await expect(shown.link).toHaveAttribute(
    "href",
    `https://github.com/${doughnutRepository}/blob/${shown.revision}/.planning/seeds/SEED-777-shared.md#shared-story`,
  );
  await expect(shown.link).toBeFocused();
  await expectNoEarlierFacts(page, earlier);
  await expectPublishedReadState(page, saved);
}
