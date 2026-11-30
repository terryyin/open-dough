// The Selected story actions among the Dashboard actions: the row that acts
// on the page's selected Taken story. A journey selects the story first, then
// presses one of the row's actions by name: Open terminal
// (./currentTakenTerminal.ts), Start execution (./keptStartJourney.ts) or
// Follow up.
import type { Locator, Page } from "@playwright/test";
import { showColumn } from "./boardColumnNavigation.ts";
import { parts } from "./dashboardParts.ts";
import { expect } from "./dashboardTest.ts";
import { storyCardOf } from "./storyCardControls.ts";
import { emptyArea, isSelected } from "./storyCardSelection.ts";

const selectedStoryActions = (page: Page): Locator =>
  parts(page).dashboardActions.getByRole("group", {
    name: "Selected story actions",
    exact: true,
  });

// The row's action named `name`, shown while a story is selected.
export const selectedStoryAction = (page: Page, name: string): Locator =>
  selectedStoryActions(page).getByRole("button", { name, exact: true });

// Selects the entry's Taken story unless it already is the selection, since
// a click on a selected story's card clears it. Where the Board has no room
// for every column, the developer first pages to Taken.
export async function selectTakenStory(entry: Locator): Promise<void> {
  const card = storyCardOf(entry);
  if (await isSelected(card)) return;
  await showColumn(entry.page(), "Taken");
  await emptyArea(card).click();
  await expect(card).toHaveClass(/\bstory-card-selected\b/);
}

// Selects the Taken card's story and answers the row's action named `name`.
export async function selectedTakenAction(
  card: Locator,
  name: string,
): Promise<Locator> {
  await selectTakenStory(card.getByRole("heading").first());
  return selectedStoryAction(card.page(), name);
}

// The selected Taken story's whole-story Follow up, offered once none of its
// retained sessions opens a terminal.
export const selectedTakenFollowUp = (card: Locator): Promise<Locator> =>
  selectedTakenAction(card, "Follow up");

// Selects a Recently done card unless it already is the selection. A heading
// click toggles, so a journey that already holds the story does not click again.
export async function selectDoneStory(card: Locator): Promise<void> {
  if (await isSelected(card)) return;
  await emptyArea(card).click();
  await expect(card).toHaveClass(/\bstory-card-selected\b/);
}

// The whole-story Follow up that used to live in the card's Story actions.
export const cardStoryFollowUp = (card: Locator, storyName: string): Locator =>
  card.getByRole("group", { name: "Story actions" }).getByRole("button", {
    name: `Follow up ${storyName}`,
    exact: true,
  });

// Selects the done card, unless it already is, and opens its toolbar Follow up.
export async function openSelectedDoneFollowUp(card: Locator): Promise<void> {
  await selectDoneStory(card);
  await selectedStoryAction(card.page(), "Follow up").click();
}

// The done list does not offer Follow up for this selected card.
export async function expectNoCompletedStoryFollowUp(
  card: Locator,
): Promise<void> {
  await selectDoneStory(card);
  await expect(selectedStoryAction(card.page(), "Follow up")).toHaveCount(0);
}
