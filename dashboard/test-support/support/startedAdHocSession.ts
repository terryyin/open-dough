// An ad hoc session started with typed text only as a journey's setup, on the
// synthetic `claude`: attached, with its terminal closed again.
import type { Locator, Page } from "@playwright/test";
import { parts, storyCardSessionOf } from "../dashboardPage.ts";
import { openProjectLaunch } from "../startSessionPage.ts";
import { closeTerminal, expectTerminalText } from "../terminalScreenPage.ts";
import { storyCard } from "../storyCardControls.ts";
import { startedSessionTerminal } from "./startedSessionTerminal.ts";

// The Taken entry of the ad hoc session started with `text`.
export const takenAdHocSession = (page: Page, text: string): Locator =>
  storyCardSessionOf(storyCard(parts(page).taken, text), "Ad hoc");

// Starts an ad hoc session on the selected project, and closes its terminal
// once the session is attached there.
export async function startAdHocAndClose(
  page: Page,
  project: string,
  text: string,
): Promise<void> {
  const launch = await openProjectLaunch(page, project);
  await (await launch.fillDraft(text)).start();
  const entry = takenAdHocSession(page, text);
  const panel = await startedSessionTerminal(page, entry);
  await expectTerminalText(panel, "attached");
  await closeTerminal(panel);
}
