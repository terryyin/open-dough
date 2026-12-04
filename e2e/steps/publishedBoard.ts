// Steps that publish a backlog and read the published Board.
import type { Locator } from "@playwright/test";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import {
  columnCountOf,
  expectPublishedRevision,
  openDirection,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { describedBacklog } from "../../dashboard/test-support/describedRevisions.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { publishCommittedBacklog } from "../../dashboard/test-support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { Given, Then, When } from "./fixtures.ts";

// A Board group that records nothing says so and counts no entries.
async function expectNoEntries(group: Locator, name: string) {
  await expect(group).toContainText(`No ${name} entries are recorded.`);
  await expect(columnCountOf(group)).toHaveText("0 entries");
}

Given(
  "a published backlog that records no stories and no direction",
  ({ page, published }) => {
    published.record(
      publishCommittedBacklog(
        page,
        describedBacklog(makeMe.aRepository.please()),
      ).revision,
    );
  },
);

When("the Board reads the published revision", async ({ page }) => {
  await openUntilRead(page);
});

Then(
  "the Taken and Backlog groups say no entries are recorded",
  async ({ page }) => {
    const { taken, backlog } = parts(page);
    await expectNoEntries(taken, "Taken");
    await expectNoEntries(backlog, "Backlog");
  },
);

Then("the Board shows no story cards", async ({ page }) => {
  await expect(parts(page).board.getByRole("article")).toHaveCount(0);
});

When("the developer opens the near-future direction", async ({ page }) => {
  await openDirection(page);
});

Then("it says no near-future direction is recorded", async ({ page }) => {
  await expect(parts(page).direction).toContainText(
    "No near-future direction is recorded.",
  );
});

Then(
  "the Board names the published revision it read without an alert",
  async ({ page, published }) => {
    await expectPublishedRevision(page, published.revision);
    await expect(page.getByRole("alert")).toHaveCount(0);
  },
);
