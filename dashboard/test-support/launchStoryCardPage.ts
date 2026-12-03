// The page the Backlog card launch specs start from: the launch journey's
// origin once Story A is taken (./launchJourney.ts), with Story B Ready for
// execution and Story C not refined in the Backlog, read and settled, and
// where each card's launch actions and dialogs are found.

import { cpSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import { publishCommittedOrigin } from "./committedOrigin.ts";
import { githubFor } from "./dashboardTest.ts";
import {
  expectSettledPage,
  parts,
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
import { defaultRepository } from "./publishedOriginBasics.ts";
import {
  expectServedHomesReach,
  routeServedHomesToPublication,
} from "./support/fixtureOriginRoute.ts";
import { sessionDetailsControl } from "./support/sessionEntryDisclosure.ts";
import { repoRoot } from "./support/repositoryRoot.ts";
import { pressStoryStart, storyStart } from "./storyCardControls.ts";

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

// Where the settled Taken/Backlog board's launch actions are found.
export function backlogLaunchers(page: Page) {
  const { backlog, taken } = parts(page);
  const card = (title: string) => backlog.getByRole("article", { name: title });
  return {
    card,
    takenStoryCard: taken.getByRole("article", { name: takenStory }),
    start: (title: string) => storyStart(card(title), "execution"),
    refine: (title: string) => storyStart(card(title), "refinement"),
  };
}

// Starts a Backlog story's refinement in Codex from its card's dialog.
export async function startRefinementInCodex(page: Page, title: string) {
  const card = backlogLaunchers(page).card(title);
  const launch = await pressStoryStart(card, "refinement");
  await (await launch.chooseHost("codex")).start();
}

export async function expectNoLaunchDialog(page: Page) {
  await expect(page.getByRole("dialog")).toHaveCount(0);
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
