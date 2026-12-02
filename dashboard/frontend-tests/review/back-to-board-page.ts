// The toolbar's Review changes, review's Back to Board leading the toolbar
// (../../src/BackToBoard.tsx) and the Board it returns to: the review closes,
// the keyboard is on Review changes, and the named card shows the page's
// current selection.
import { expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import {
  dashboardActions,
  recentStories,
} from "../navigation/dashboard-header-reading.ts";
import { fitsViewport } from "../navigation/frame-icon-control.ts";

export const backToBoard = dashboardActions.getByRole("button", {
  name: "Back to Board",
  exact: true,
});
const intent = page.getByRole("main", { name: "Intent", exact: true });
export const reviewChanges = dashboardActions.getByRole("button", {
  name: "Review changes",
  exact: true,
});

// Review's toolbar reads Back to Board, Recent stories showing only its name
// or the whole-project scope, then the story's actions, and Start session at
// the right end. Review changes does not show.
export async function expectReviewToolbar(scope?: "Whole project") {
  await expect.element(backToBoard).toBeVisible();
  const buttons = [
    ...dashboardActions.element().querySelectorAll("button"),
  ].map((button) => button.getAttribute("aria-label") ?? button.textContent);
  expect(buttons[0]).toBe("Back to Board");
  expect(buttons[1]).toMatch(/^Recent stories,/);
  expect(buttons.at(-1)).toMatch(/^Start session in /);
  expect(buttons).not.toContain("Review changes");
  expect(
    recentStories.element().querySelector(".dashboard-action-label")
      ?.textContent,
  ).toBe(scope === undefined ? "Recent stories" : `Recent stories${scope}`);
}

// Activates Back to Board from the keyboard, or by a trusted tap where it is
// shown whole, as on a phone.
export async function returnToBoard(using: "keyboard" | "pointer") {
  await expect.element(backToBoard).toBeVisible();
  if (using === "pointer") {
    expect(fitsViewport(backToBoard.element())).toBe(true);
    await backToBoard.click();
    return;
  }
  (backToBoard.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
}

// The Board is shown: review is closed.
export async function expectBoard() {
  await expect.element(intent).not.toBeInTheDocument();
}

export async function expectBoardWith(selected: string | undefined) {
  await expectBoard();
  await expect.element(reviewChanges).toHaveFocus();
  if (selected !== undefined)
    await boardReading.expectStorySelection(storyCard(selected), true);
  else
    expect(
      document.querySelector(".story-card-selected"),
      "no story selected",
    ).toBeNull();
}
