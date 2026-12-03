// What the session-choice dialog specs share: Story A's Backlog card on a
// page reading the real bare origin as GitHub would (./committedOrigin.ts),
// origin's trunk, and a Session choice's radio.

import type { Locator, Page } from "@playwright/test";
import { publishCommittedOrigin } from "../committedOrigin.ts";
import type { StoryWorkflow } from "../storyActionNames.ts";
import { parts } from "../dashboardPage.ts";
import { git } from "./startOriginObservation.ts";

// A bare origin a Board reads: a start origin, or an installed catalog
// project's origin (./catalogProjectOrigin.ts).
export type BoardOrigin = { readonly origin: string };

export const originMain = (origin: BoardOrigin) =>
  git(origin.origin, "rev-parse", "main");

// Story A's card on a Board published at the origin's main as it is now.
export async function openBacklog(page: Page, origin: BoardOrigin) {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: await originMain(origin),
    repository: "terryyin/open-dough",
  });
  await page.goto("/");
  return parts(page).backlog.getByRole("article", { name: "Story A" });
}

export const radio = (dialog: Locator, group: string, name: string) =>
  dialog
    .getByRole("group", { name: group })
    .getByRole("radio", { name, exact: true });

// Each Host as a launch dialog's name ends with it.
export const hostNames = {
  claude: "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
} as const;
export type LaunchHost = keyof typeof hostNames;

// A story's launch dialog, found by the name that follows its workflow and
// Host.
export const storyLaunchDialog = (
  page: Page,
  workflow: StoryWorkflow,
  host: LaunchHost = "claude",
) =>
  page.getByRole("dialog", {
    name: `Start ${workflow} in ${hostNames[host]}`,
  });

// Selects the open launch dialog's Host, a story's or the project's.
export const selectHost = (page: Page, host: LaunchHost) =>
  page.getByLabel("Host", { exact: true }).selectOption(host);

// Selects the open story launch dialog's Host and returns the dialog as it is
// then named.
export async function chooseHost(
  page: Page,
  workflow: StoryWorkflow,
  host: LaunchHost,
) {
  await selectHost(page, host);
  return storyLaunchDialog(page, workflow, host);
}

export const startButton = (dialog: Locator) =>
  dialog.getByRole("button", { name: "Start", exact: true });

const baseCiWarnings = {
  failed: { heading: "Base CI failed", proceed: "Continue on failing base" },
  running: {
    heading: "Base CI still running",
    proceed: "Continue while CI runs",
  },
  unread: {
    heading: "Base CI could not be read",
    proceed: "Continue without CI result",
  },
} as const;
export type BaseCiWarningState = keyof typeof baseCiWarnings;

// The launch dialog's base CI warning for one judged state: its heading, which
// takes focus, and its Back and Continue controls.
export function baseCiWarning(
  scope: Page | Locator,
  state: BaseCiWarningState,
) {
  const { heading, proceed } = baseCiWarnings[state];
  return {
    heading: scope.getByRole("heading", { name: heading }),
    back: scope.getByRole("button", { name: "Back" }),
    proceed: scope.getByRole("button", { name: proceed }),
  };
}

// The launch dialog's warning about existing changes in the execution
// checkout: its heading, which takes focus, and its Back and Continue controls.
export function existingChangesWarning(scope: Page | Locator) {
  return {
    heading: scope.getByRole("heading", {
      name: "Existing changes in the execution checkout",
    }),
    back: scope.getByRole("button", { name: "Back" }),
    proceed: scope.getByRole("button", {
      name: "Continue with existing changes",
    }),
  };
}
