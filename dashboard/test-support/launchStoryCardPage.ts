// The page the Backlog card launch specs start from: the launch journey's
// origin once Story A is taken (./launchJourney.ts), with Story B Ready for
// execution and Story C not refined in the Backlog, read and settled, and
// where each card's launch actions and dialogs are found, and the project
// actions row's Start session button and dialog.

import { cpSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import { publishCommittedOrigin } from "./committedOrigin.ts";
import { githubFor } from "./dashboardTest.ts";
import {
  expectSettledPage,
  parts,
  sessionEntriesIn,
  storyCardSessions,
} from "./dashboardPage.ts";
import {
  notRefinedStory,
  readyStory,
  takenStory,
  type LaunchJourney,
} from "./launchJourney.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { optionsDefinitionSchema } from "../src/commandOptions.ts";
import { launchWaitMs } from "./support/launchWait.ts";
import { defaultRepository } from "./publishedOriginBasics.ts";
import {
  expectServedHomesReach,
  routeServedHomesToPublication,
} from "./support/fixtureOriginRoute.ts";
import { sessionDetailsControl } from "./support/sessionEntryDisclosure.ts";
import {
  chooseHost,
  type LaunchHost,
  radio,
  startButton,
  storyLaunchDialog,
} from "./support/sessionDialog.ts";
import { repoRoot } from "./support/repositoryRoot.ts";
import type { StoryWorkflow } from "./storyActionNames.ts";
import { storyStart } from "./storyCardControls.ts";

// Installs the real refinement skill's references, its options definition
// among them, in the project the dashboard reads (under `home`); its scripts
// stay out, so the project does not establish a preparation and a launch only
// starts the session. Answers the file of the options definition.
const refinementSkill = "dough-story-refinement";
const shippedReferences = path.join(
  repoRoot,
  "Distribution",
  "src",
  "skills",
  refinementSkill,
  "references",
);

export function installRefinementSkill(home: string) {
  const installed = path.join(home, "git", "open-dough", ".claude", "skills");
  cpSync(
    shippedReferences,
    path.join(installed, refinementSkill, "references"),
    {
      recursive: true,
    },
  );
  return path.join(
    installed,
    refinementSkill,
    "references",
    "refinement-options.json",
  );
}

// The options definition the real refinement skill ships, with the fields
// only its agent reads, and focuses listed even when it has none.
export function shippedRefinementDefinition() {
  const shipped: unknown = JSON.parse(
    readFileSync(
      path.join(shippedReferences, "refinement-options.json"),
      "utf8",
    ),
  );
  const definition = optionsDefinitionSchema.parse(shipped);
  return {
    ...(shipped as object),
    ...definition,
    focuses: definition.focuses ?? [],
  };
}

export const groupedOptions = makeMe.anOptionsDefinition
  .withExclusiveApproachExample()
  .please();

// Where origin places the launch journey's stories; session state never
// moves one.
export const takenBacklogStories = {
  taken: [takenStory],
  backlog: [readyStory, notRefinedStory],
};

export async function openTakenBacklog(page: Page, journey: LaunchJourney) {
  await publishCommittedOrigin(page, {
    repoDir: journey.origin,
    revision: journey.taken,
    repository: defaultRepository,
  });
  const github = githubFor(page);
  routeServedHomesToPublication(github, defaultRepository);
  expectServedHomesReach(github, defaultRepository, journey.taken);
  await page.goto("/");
  await expectSettledPage(page, takenBacklogStories);
  return backlogLaunchers(page);
}

// Where the settled Taken/Backlog board's launch actions and their Claude Code
// dialogs are found.
export function backlogLaunchers(page: Page) {
  const { backlog, taken } = parts(page);
  const card = (title: string) => backlog.getByRole("article", { name: title });
  return {
    card,
    takenStoryCard: taken.getByRole("article", { name: takenStory }),
    start: (title: string) => storyStart(card(title), "execution"),
    dialog: storyLaunchDialog(page, "execution"),
    refine: (title: string) => storyStart(card(title), "refinement"),
    refinementDialog: storyLaunchDialog(page, "refinement"),
  };
}

// Starts a Backlog story's refinement in Codex from its card's dialog.
export async function startRefinementInCodex(page: Page, title: string) {
  await (await backlogLaunchers(page).refine(title)).click();
  await startButton(await chooseHost(page, "refinement", "codex")).click();
}

export async function expectNoLaunchDialog(page: Page) {
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

// Opens a launch dialog's options disclosure, which starts closed; an open
// one stays open.
export async function showOptions(dialog: Locator) {
  const summary = dialog.page().locator("summary", { hasText: "options" });
  const disclosure = dialog.locator("details", { has: summary });
  if ((await disclosure.getAttribute("open")) === null) {
    await disclosure.locator("summary").click();
  }
}

export function storyLaunchChoices(dialog: Locator) {
  const options = dialog.getByRole("group", { name: "Options" });
  const option = (name: string) =>
    options.getByRole("checkbox", { name, exact: true });
  const model = dialog.getByRole("combobox", { name: "Model" });
  const effort = dialog.getByRole("combobox", { name: "Reasoning effort" });
  return {
    option,
    options,
    optionGroup: (name: string) => options.getByRole("group", { name }),
    groupChoice: (group: string, name: string) => radio(options, group, name),
    command: dialog.locator("code"),
    model,
    effort,
    cancel: () => dialog.getByRole("button", { name: "Cancel" }).click(),
    async chooseOption(name: string) {
      await showOptions(dialog);
      await option(name).check();
    },
    chooseHost: (workflow: StoryWorkflow, host: LaunchHost) =>
      chooseHost(dialog.page(), workflow, host),
    chooseModel: (alias: string) => model.selectOption(alias),
    chooseEffort: (level: string) => effort.selectOption(level),
    async showsRemovedOption(name: string, explanation: string) {
      await expect(dialog).toContainText(explanation);
      await expect(option(name)).toHaveCount(0);
    },
    // The dialog shows the case's explanation in place of any option.
    async showsNoOptions(explanation: string) {
      await expect(dialog.getByText(explanation)).toBeVisible();
      await expect(options).toHaveCount(0);
    },
    async showsModels(selected: string, labels: string[]) {
      await expect(model).toHaveValue(selected);
      await expect(model.locator("option")).toHaveText(labels);
    },
  };
}

export async function showsRecordedRefinementOptions(
  card: Locator,
  expected: string,
) {
  const entry = storyCardSessions(card);
  await expect(entry).toHaveCount(1);
  await sessionDetailsControl(entry).click();
  await expect(entry.getByText(expected, { exact: true })).toBeVisible();
}

export const startSession = (page: Page, project: string) =>
  page.getByRole("button", { name: `Start session in ${project}` });

export const startSessionDialog = (page: Page, project: string) =>
  page.getByRole("dialog", {
    name: `Start a session in ${project} in Claude Code`,
  });

export const startSessionField = (dialog: Locator) =>
  dialog.getByRole("textbox", {
    name: "What would you like to talk about? (optional)",
  });

// Opens the project's Start session dialog: the opening button, which takes
// focus back on Cancel, the dialog, its text field and its Start button.
export async function openStartSession(page: Page, project: string) {
  const button = startSession(page, project);
  await button.click();
  const dialog = startSessionDialog(page, project);
  const start = startButton(dialog);
  return {
    button,
    dialog,
    instruction: startSessionField(dialog),
    start,
    submit: () => start.click(),
  };
}

// A story launch dialog's instruction field.
export const instructionField = (dialog: Locator) =>
  dialog.getByRole("textbox", { name: "Instruction (optional)" });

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
