// The browser's Back, Forward and reload follow the developer's project
// choice, Review changes and Back to Board, and System settings returns to
// the page it was opened from, even after a reload. Open Dough and Doughnut publish catalog stories
// that neither configures Intent locations for. A review bookmark opened on
// a fresh visit returns to its own project's Board. The mounted
// development-intent-frame specs cover the Board and review content.

import type { Page } from "@playwright/test";
import { catalogPublications } from "../../dashboard/test-support/catalogProjectRecords.ts";
import {
  chooseProject,
  expectProjectChoice,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  expectAddress,
  expectNotConfiguredIntent,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  doughnutProject,
  expectCatalogStories,
  openDoughProject,
} from "../../dashboard/test-support/projectCatalogJourney.ts";
import { returnToBoard } from "../../dashboard/test-support/reviewChangesPage.ts";
import { sidePanelPages } from "../../dashboard/test-support/sidePanelPages.ts";
import {
  back,
  settings,
} from "../../dashboard/test-support/support/systemSettingsPage.ts";

test.use({
  projectFolders: ["open-dough", "doughnut"],
  viewport: { width: 1440, height: 900 },
});

// Commits Open Dough's and Doughnut's catalog files alone, each as the
// fixture committer's one trunk commit of its project.
async function publishCatalogStories(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  for (const { repository, files } of [
    catalogPublications.openDough,
    catalogPublications.doughnut,
  ])
    await publishCommittedFileHistory(
      page,
      makeMe.aRepository
        .withCheckoutIdentity(fixtureCommitter)
        .withRevision("published", { backlog: null, files })
        .please(),
      { repository, trunk: "published", afterGitHubStops },
    );
}

test("Back, Forward, reload and System settings return to the chosen project and its Board or review", async ({
  afterGitHubStops,
  page,
}) => {
  const view =
    await test.step("Given Open Dough's published Development stories", async () => {
      await publishCatalogStories(page, afterGitHubStops);
      await page.goto("/");
      await expectCatalogStories(page, openDoughProject);
      return sidePanelPages(page);
    });
  await test.step("When I read Open Dough's Intent and then choose Doughnut", async () => {
    await view.phase("Review changes", ({ board }) => board.reviewChanges());
    await expectNotConfiguredIntent(page, "Open Dough");
    await chooseProject(page, "Doughnut");
    await expectNotConfiguredIntent(page, "Doughnut");
  });

  await test.step("When I go Back twice", async () => {
    await page.goBack();
    await expectNotConfiguredIntent(page, "Open Dough");
    await page.goBack();
  });
  await test.step("Then I see Open Dough's Board at the default address", async () => {
    await expectCatalogStories(page, openDoughProject);
    await expect(parts(page).board).toBeVisible();
    expectAddress(page, { project: null, perspective: null });
  });
  await test.step("When I go Forward twice and reload", async () => {
    await page.goForward();
    await expectNotConfiguredIntent(page, "Open Dough");
    await page.goForward();
    await page.reload();
  });
  await test.step("Then Doughnut's Intent still matches the address", async () => {
    await expectProjectChoice(page, "Doughnut");
    await expectNotConfiguredIntent(page, "Doughnut");
    expectAddress(page, { project: "doughnut", perspective: "intent" });
  });

  const heading = page.getByRole("heading", {
    name: "System settings",
    exact: true,
  });
  await test.step("When I open System settings, reload, and go Back", async () => {
    await settings(page).click();
    await expect(heading).toBeFocused();
    await page.reload();
    await expect(heading).toBeVisible();
    await back(page).click();
  });
  await test.step("Then Doughnut's Intent returns with focus on System settings", async () => {
    await expectNotConfiguredIntent(page, "Doughnut");
    await expect(settings(page)).toBeFocused();
    expectAddress(page, { project: "doughnut", perspective: "intent" });
  });
  await test.step("When I go Back to Board and reload", async () => {
    await view.phase("Back to Board", ({ intent }) => intent.backToBoard());
    await page.reload();
  });
  await test.step("Then Doughnut's own Board shows", async () => {
    await expectProjectChoice(page, "Doughnut");
    await expect(parts(page).board).toBeVisible();
    await expectCatalogStories(page, doughnutProject);
    await expect(parts(page).board).not.toContainText(openDoughProject.taken);
  });
});

test("a second project's review bookmark returns to that project's Board through history and reload", async ({
  afterGitHubStops,
  page,
}) => {
  await test.step("Given Doughnut's review opened from its bookmark on a fresh visit", async () => {
    await publishCatalogStories(page, afterGitHubStops);
    await page.goto("/?project=doughnut&perspective=intent");
    await expectNotConfiguredIntent(page, "Doughnut");
  });
  await test.step("When I go Back to Board", () => returnToBoard(page));
  await test.step("Then Doughnut's Board shows at its address", async () => {
    await expectProjectChoice(page, "Doughnut");
    await expectCatalogStories(page, doughnutProject);
    expectAddress(page, { project: "doughnut", perspective: null });
  });
  await test.step("When I go Back, then Forward and reload", async () => {
    await page.goBack();
    await expectNotConfiguredIntent(page, "Doughnut");
    expectAddress(page, { project: "doughnut", perspective: "intent" });
    await page.goForward();
    await page.reload();
  });
  await test.step("Then Doughnut's Board still matches the address", async () => {
    await expectProjectChoice(page, "Doughnut");
    await expectCatalogStories(page, doughnutProject);
    expectAddress(page, { project: "doughnut", perspective: null });
  });
});
