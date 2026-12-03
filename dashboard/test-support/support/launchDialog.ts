// The launch dialog's controls, a story's or the project's Start session: its
// name, which follows the workflow and Host, the Host selection, a choice's
// radio, the Start button, and the base CI and existing-changes warnings.

import { expect, type Locator, type Page } from "@playwright/test";
import type { StoryWorkflow } from "../storyActionNames.ts";
import { tapWhereShown } from "../controlReachability.ts";
import { pickImagesInDialog } from "./launchAttachmentFixtures.ts";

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
) => new LaunchDialog(page, { workflow }, host).dialog;

// Selects the open launch dialog's Host, a story's or the project's.
export const selectHost = (scope: Page | Locator, host: LaunchHost) =>
  scope.getByLabel("Host", { exact: true }).selectOption(host);

// Selects the open story launch dialog's Host and returns the dialog as it is
// then named.
export async function chooseHost(
  page: Page,
  workflow: StoryWorkflow,
  host: LaunchHost,
) {
  const launch = await new LaunchDialog(page, { workflow }).chooseHost(host);
  return launch.dialog;
}

export const startButton = (dialog: Locator) =>
  dialog.getByRole("button", { name: "Start", exact: true });

const draftNames = {
  story: "Instruction (optional)",
  project: "What would you like to talk about? (optional)",
} as const;

// The draft field of a story's or the project's launch dialog.
export const draftField = (dialog: Locator, of: keyof typeof draftNames) =>
  dialog.getByRole("textbox", { name: draftNames[of] });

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

// The launch dialog's base CI warning for one judged state: its heading, which
// takes focus, and its Back and Continue controls.
export function baseCiWarning(
  scope: Page | Locator,
  state: keyof typeof baseCiWarnings,
) {
  const { heading, proceed } = baseCiWarnings[state];
  return {
    heading: scope.getByRole("heading", { name: heading }),
    back: scope.getByRole("button", { name: "Back" }),
    proceed: scope.getByRole("button", { name: proceed }),
  };
}

// Whichever base CI warning's Continue is offered in `scope`.
export const baseCiProceed = (scope: Page | Locator) =>
  scope.getByRole("button", {
    name: new RegExp(
      Object.values(baseCiWarnings)
        .map(({ proceed }) => proceed)
        .join("|"),
    ),
  });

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

type LaunchContext =
  { readonly workflow: StoryWorkflow } | { readonly project: string };

const contextName = (context: LaunchContext, host: LaunchHost) =>
  "workflow" in context
    ? `Start ${context.workflow} in ${hostNames[host]}`
    : `Start a session in ${context.project} in ${hostNames[host]}`;

// The open launch dialog, a story's or the project's, found by the name its
// context and Host give it. Choosing a Host renames it, so later actions find
// it as renamed. Opening actions hand it over; Start leaves the dialog's
// closing to the scenario.
export class LaunchDialog {
  #host: LaunchHost;

  constructor(
    readonly page: Page,
    readonly context: LaunchContext,
    host: LaunchHost = "claude",
  ) {
    this.#host = host;
  }

  get dialog() {
    return this.page.getByRole("dialog", {
      name: contextName(this.context, this.#host),
    });
  }

  get startButton() {
    return startButton(this.dialog);
  }

  get draft() {
    const of = "workflow" in this.context ? "story" : "project";
    return draftField(this.dialog, of);
  }

  get model() {
    return this.dialog.getByLabel("Model", { exact: true });
  }

  get effort() {
    return this.dialog.getByLabel("Reasoning effort", { exact: true });
  }

  radio(group: string, name: string) {
    return radio(this.dialog, group, name);
  }

  async chooseHost(host: LaunchHost) {
    await selectHost(this.page, host);
    this.#host = host;
    return this;
  }

  async chooseModel(model: string) {
    await this.model.selectOption(model);
    return this;
  }

  async chooseEffort(effort: string) {
    await this.effort.selectOption(effort);
    return this;
  }

  async choose(group: string, name: string) {
    await this.radio(group, name).check();
    return this;
  }

  async fillDraft(text: string) {
    await this.draft.fill(text);
    return this;
  }

  async attach(files: string[]) {
    await pickImagesInDialog(this.page, this.dialog, files);
    return this;
  }

  async start() {
    await this.startButton.click();
    return this;
  }

  // Start by touch, where it is shown.
  async tapStart() {
    await tapWhereShown(this.startButton);
    return this;
  }

  baseCiWarning(state: keyof typeof baseCiWarnings) {
    return baseCiWarning(this.dialog, state);
  }

  // Whichever base CI warning's Continue the dialog offers.
  get anyBaseCiProceed() {
    return baseCiProceed(this.dialog);
  }

  // Waits until the dialog closes or offers a base CI Continue.
  async closesOrOffersProceed() {
    const offering = baseCiProceed(this.page);
    await this.dialog.filter({ hasNot: offering }).waitFor({ state: "hidden" });
    return this;
  }

  existingChangesWarning() {
    return existingChangesWarning(this.dialog);
  }

  async expectStartEnabled(enabled = true) {
    await (enabled
      ? expect(this.startButton).toBeEnabled()
      : expect(this.startButton).toBeDisabled());
    return this;
  }

  async showsName(expected: string) {
    await expect(
      this.page.getByRole("dialog", { name: expected, exact: true }),
    ).toBeVisible();
    return this;
  }

  async expectShown() {
    await expect(this.dialog).toBeVisible();
    return this;
  }

  async expectHidden() {
    await expect(this.dialog).toBeHidden();
    return this;
  }

  isShown() {
    return this.dialog.isVisible();
  }
}
