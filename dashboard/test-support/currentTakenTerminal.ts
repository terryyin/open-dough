// The current terminal of a Taken story: the one place a launch journey asks
// to open, find or return focus to the terminal of the session its start just
// made Taken. `entry` is that story's current Session entry; assertions about
// the session's listing and host identity stay on the entry itself. A Backlog,
// retained Done or secondary session keeps its own entry access
// (./sessionEntryAccess.ts).
import type { Locator } from "@playwright/test";
import { openTerminalControl } from "./sessionEntryAccess.ts";
import { openTerminalFromEntry } from "./terminalScreenPage.ts";

// The control that opens the Taken story's current terminal and takes the
// keyboard back when that terminal closes.
export const currentTakenTerminalControl = (entry: Locator): Locator =>
  openTerminalControl(entry);

export const openCurrentTakenTerminal = (entry: Locator): Promise<void> =>
  openTerminalFromEntry(entry);
