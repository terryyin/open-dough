// The current terminal of a Taken story: the one place a launch journey asks
// to open, find or return focus to the terminal of the session its start just
// made Taken. Dashboard actions offers it as the selected story's Open
// terminal, so a journey selects the story first. `entry` is that story's
// current Session entry; assertions about the session's listing and host
// identity stay on the entry itself. A Backlog, retained Done or secondary
// session keeps its own entry access (./sessionEntryAccess.ts).
import type { Locator } from "@playwright/test";
import { showColumn } from "./boardColumnNavigation.ts";
import { parts } from "./dashboardParts.ts";
import { expect } from "./dashboardTest.ts";
import { storyCardOf } from "./storyCardControls.ts";
import { emptyArea, isSelected } from "./storyCardSelection.ts";

// The control that opens the selected Taken story's current terminal and
// takes the keyboard back when that terminal closes.
export const currentTakenTerminalControl = (entry: Locator): Locator =>
  parts(entry.page())
    .dashboardActions.getByRole("group", {
      name: "Selected story actions",
      exact: true,
    })
    .getByRole("button", { name: "Open terminal", exact: true });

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

// The selected story's actions offer the entry's current terminal.
export async function expectCurrentTakenTerminalOffered(
  entry: Locator,
): Promise<void> {
  await selectTakenStory(entry);
  await expect(currentTakenTerminalControl(entry)).toBeVisible();
}

export async function openCurrentTakenTerminal(entry: Locator): Promise<void> {
  await selectTakenStory(entry);
  await currentTakenTerminalControl(entry).click();
}
