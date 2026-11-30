// The current terminal of a Taken story: the one place a launch journey asks
// to open, find or return focus to the terminal of the session its start just
// made Taken. Dashboard actions offers it as the selected story's Open
// terminal, so a journey selects the story first. `entry` is that story's
// current Session entry; assertions about the session's listing and host
// identity stay on the entry itself. A Backlog, retained Done or secondary
// session keeps its own entry access (./sessionEntryAccess.ts).
import type { Locator } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import {
  selectedStoryAction,
  selectTakenStory,
} from "./selectedStoryActions.ts";

// The control that opens the selected Taken story's current terminal and
// takes the keyboard back when that terminal closes.
export const currentTakenTerminalControl = (entry: Locator): Locator =>
  selectedStoryAction(entry.page(), "Open terminal");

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
