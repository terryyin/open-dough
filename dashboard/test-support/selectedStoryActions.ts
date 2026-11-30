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
