// The project actions row's Start session button and the dialog it opens, on
// any Host, and how a session it started settles: Dashboard actions goes quiet
// and local Taken lists the session.

import { expect, type Locator, type Page } from "@playwright/test";
import { nextAcceptedAttemptId } from "./acceptedAttemptPage.ts";
import { settledOutcome } from "./acceptedAttempts.ts";
import { parts, sessionEntriesIn } from "./dashboardPage.ts";
import type { DashboardServer } from "./support/dashboardServer.ts";
import { launchWaitMs } from "./support/launchWait.ts";
import { pickImagesInDialog } from "./support/launchAttachmentFixtures.ts";
import {
  hostNames,
  type LaunchHost,
  selectHost,
  startButton,
} from "./support/launchDialog.ts";

export const startSession = (page: Page, project: string) =>
  page.getByRole("button", { name: `Start session in ${project}` });

export const startSessionDialog = (
  page: Page,
  project: string,
  host: LaunchHost = "claude",
) =>
  page.getByRole("dialog", {
    name: `Start a session in ${project} in ${hostNames[host]}`,
  });

export const startSessionField = (dialog: Locator) =>
  dialog.getByRole("textbox", {
    name: "What would you like to talk about? (optional)",
  });

// Opens the project's Start session dialog, on the Host given: the opening
// button, which takes focus back on Cancel, the dialog as that Host names it,
// its text field, its Attach images picker and its Start button.
export async function openStartSession(
  page: Page,
  project: string,
  host: LaunchHost = "claude",
) {
  const button = startSession(page, project);
  await button.click();
  if (host !== "claude") await selectHost(page, host);
  const dialog = startSessionDialog(page, project, host);
  const start = startButton(dialog);
  return {
    button,
    dialog,
    instruction: startSessionField(dialog),
    attach: (files: string[]) => pickImagesInDialog(page, dialog, files),
    start,
    submit: () => start.click(),
  };
}

// Start on a reviewed draft: the dialog closes once the accepted start
// settles, and the caller reads that start's native request from the
// returned outcome.
export async function startAndSettle(
  page: Page,
  dashboard: DashboardServer,
  { dialog, submit }: { dialog: Locator; submit: () => Promise<void> },
) {
  const accepted = nextAcceptedAttemptId(page);
  await submit();
  const outcome = await settledOutcome(dashboard, await accepted);
  await expect(dialog).toBeHidden();
  return outcome;
}

// After an ad-hoc Start finishes local startup, Dashboard actions shows
// neither progress nor a success log. Waits as long as the start itself may
// (./support/launchWait.ts).
export async function expectQuietAdHocActionsRow(page: Page): Promise<void> {
  await expect(
    parts(page).dashboardActions.getByText(/^Starting a session in /),
  ).toHaveCount(0, { timeout: launchWaitMs });
  await expect(parts(page).adHocStarted).toHaveCount(0);
}

// The session a Start session dialog started, as local Taken lists it once
// startup progress has cleared. A read during the start may already list the
// session while Local startup is still in progress, so this waits for that
// quiet settlement, as long as the start itself may.
export async function startedSession(page: Page): Promise<Locator> {
  await expectQuietAdHocActionsRow(page);
  const recent = sessionEntriesIn(parts(page).taken);
  await expect(recent).toHaveCount(1, { timeout: launchWaitMs });
  return recent;
}
