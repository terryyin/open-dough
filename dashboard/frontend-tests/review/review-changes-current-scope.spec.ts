// Review changes in the Dashboard action row opens the selected story's
// whole-story comparison. The card buttons stay for this interim.

import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { fitsViewport } from "../navigation/frame-icon-control.ts";
import { intentStoryCompare } from "../intent/intent-story-compare-page.ts";
import { backToBoard, reviewChanges } from "./back-to-board-page.ts";
import {
  dashboardActions,
  recentStories,
} from "../navigation/dashboard-header-reading.ts";
import {
  backlog,
  expectFirstChangedFile,
  mountTakenReview,
  noComparison,
  openBacklogReview,
  phone,
  selectStory,
  taken,
  wide,
} from "./selected-story-review-mount.ts";

function edge(control: { element: () => Element }, side: "left" | "right") {
  return control.element().getBoundingClientRect()[side];
}

test("a selected Taken story opens its first changed file in Intent", async () => {
  const asked = await mountTakenReview(wide);
  await selectStory(taken.title);

  await expect.element(reviewChanges).toBeVisible();
  expect(
    reviewChanges
      .element()
      .querySelector(".dashboard-action-label")
      ?.checkVisibility() ?? false,
  ).toBe(true);
  expect(edge(reviewChanges, "left")).toBeGreaterThanOrEqual(
    edge(recentStories, "right"),
  );
  expect(
    edge(
      dashboardActions.getByRole("button", {
        name: "Start session in Open Dough",
        exact: true,
      }),
      "right",
    ),
  ).toBeCloseTo(edge(dashboardActions, "right"), 0);

  await reviewChanges.click();
  await expectFirstChangedFile(asked);
});

test("a selected Backlog story with no landed run explains that no comparison is available", async () => {
  await openBacklogReview();

  const storyView = intentStoryCompare();
  await expect.element(backToBoard).toBeVisible();
  await expect
    .element(
      storyView.header.getByRole("heading", {
        name: backlog.title,
        exact: true,
      }),
    )
    .toBeVisible();
  await expect
    .element(noComparison())
    .toHaveTextContent("No comparison is available.");
});

test("at 390px Review changes is an icon that opens the same scope", async () => {
  const asked = await mountTakenReview(wide);
  await selectStory(taken.title);
  await page.viewport(phone.width, phone.height);

  await expect.element(reviewChanges).toHaveAccessibleName("Review changes");
  expect(
    reviewChanges
      .element()
      .querySelector(".dashboard-action-label")
      ?.checkVisibility() ?? false,
  ).toBe(false);
  expect(
    reviewChanges
      .element()
      .querySelector("svg.lucide-git-compare")
      ?.checkVisibility() ?? false,
  ).toBe(true);
  expect(edge(reviewChanges, "left")).toBeGreaterThanOrEqual(
    edge(recentStories, "right"),
  );
  const tooltip = reviewChanges
    .element()
    .parentElement?.querySelector(".frame-tooltip > span");
  if (tooltip === null || tooltip === undefined)
    throw new Error("Review changes has no tooltip.");
  expect(tooltip.textContent).toBe("Review changes");
  await reviewChanges.hover();
  await expect
    .poll(() => tooltip.checkVisibility() && fitsViewport(tooltip))
    .toBe(true);
  await userEvent.unhover(reviewChanges);

  await reviewChanges.click();
  await expectFirstChangedFile(asked);
});
