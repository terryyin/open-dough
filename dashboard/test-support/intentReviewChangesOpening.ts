// What opens a story's review in Intent: select the story, then press the
// toolbar's Review changes. A second click on the card's empty area clears
// the selection, so this clicks only when the story is not already selected.
// A session entry's Review session changes opens that session's scope.
// The review's Back to Board returns to the Board.
import { expect, type Locator, type Page } from "@playwright/test";
import {
  showColumn,
  type ColumnName,
  columns,
} from "./boardColumnNavigation.ts";
import { parts } from "./dashboardParts.ts";
import { IntentReviewChanges } from "./intentReviewChangesPage.ts";
import { emptyArea } from "./storyCardSelection.ts";
import { reviewAfter } from "./support/launchLandingReview.ts";

const isColumnName = (name: string): name is ColumnName =>
  columns.some((column) => column === name);

// A paged Board keeps a column attached with no box. Bring that column into
// view the way a developer does, then the card can be selected.
async function showCardColumn(card: Locator) {
  const name = await card.evaluate((element) => {
    const column = element.closest("section.column, section.recently-done");
    return column?.querySelector("header h2")?.textContent ?? "";
  });
  if (isColumnName(name)) await showColumn(card.page(), name);
}

// The toolbar's Review changes. This module is the only place that names
// where that control lives; reviewChangesPage re-exports the opening.
export const toolbarReviewChanges = (page: Page) =>
  parts(page).dashboardActions.getByRole("button", {
    name: "Review changes",
    exact: true,
  });

async function selectStory(card: Locator) {
  await showCardColumn(card);
  const selected = await card.evaluate((element) =>
    element.classList.contains("story-card-selected"),
  );
  if (selected) return;
  await emptyArea(card).click();
  await expect(card).toHaveClass(/story-card-selected/);
}

// The toolbar offers Review changes once the story's card is on the Board
// and the action is enabled. Callers that then take the origin offline need
// the card to be present first.
export async function expectReviewChangesOffered(card: Locator) {
  await showCardColumn(card);
  await expect(card).toBeVisible();
  await expect(toolbarReviewChanges(card.page())).toBeEnabled();
}

async function readyToolbar(page: Page, card: Locator) {
  await selectStory(card);
  const action = toolbarReviewChanges(page);
  await expect(action).toBeEnabled();
  return action;
}

// Select the story, then press the toolbar's Review changes. The review
// response stays with the caller.
export async function pressToolbarReviewChanges(
  page: Page,
  card: Locator,
  using: "mouse" | "keyboard" = "keyboard",
) {
  const action = await readyToolbar(page, card);
  await (using === "keyboard" ? action.press("Enter") : action.click());
}

export async function openIntentReviewChanges(page: Page, card: Locator) {
  const answer = await reviewAfter(
    page,
    await readyToolbar(page, card),
    "keyboard",
    "settled",
  );
  return new IntentReviewChanges(page, answer);
}

export async function beginIntentReviewChanges(page: Page, card: Locator) {
  const answer = await reviewAfter(
    page,
    await readyToolbar(page, card),
    "keyboard",
  );
  return new IntentReviewChanges(page, answer);
}

export const publishedSessionReviewControl = (entry: Locator) =>
  entry.getByRole("button", { name: "Review session changes", exact: true });

// A session entry's Review session changes opens Intent at that session.
export async function openPublishedSessionReviewChanges(
  page: Page,
  entry: Locator,
) {
  const answer = await reviewAfter(
    page,
    publishedSessionReviewControl(entry),
    "keyboard",
    "settled",
    "session",
  );
  return new IntentReviewChanges(page, answer);
}

// The review's Back to Board, pressed from the keyboard, leaves review for
// the project's Board.
export async function returnToBoard(page: Page) {
  await page
    .getByRole("button", { name: "Back to Board", exact: true })
    .press("Enter");
  await expect(parts(page).board).toBeVisible();
  await expect(parts(page).intent).toHaveCount(0);
}
