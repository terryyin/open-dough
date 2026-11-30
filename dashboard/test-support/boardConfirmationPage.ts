// The Board's confirmation note in the project actions row
// (../src/ProjectActions.tsx): when origin last confirmed the shown revision.
import { expect, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";

const actions = (page: Page) => parts(page).projectActions;
const checkedTime = (page: Page) =>
  actions(page).locator(".board-checked-at time");

// The instant the shown confirmation names, once the Board says it.
export async function boardConfirmedAt(page: Page) {
  await expect(actions(page)).toContainText("Checked");
  const at = await checkedTime(page).getAttribute("datetime");
  if (at === null) throw new Error("The Board names no confirmation time.");
  return at;
}
