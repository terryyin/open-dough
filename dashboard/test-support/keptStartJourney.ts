// A claim published without a session, kept on this machine as a start: the
// real installed `execution-start.mjs` and a real bare origin
// (./support/startOrigin.ts) stand behind the page, which reads that origin as
// GitHub would (./committedOrigin.ts); the synthetic `claude` refuses the
// first launch. The card then says "Launch failed:" and that the story is
// Taken by the Agent its claim names, no session started, with the workspace;
// once origin shows the story Taken and the page is reloaded, Story A,
// selected, offers Start execution among the Dashboard actions rather than on
// its card (../../e2e/launches/agent-launch-start-taken.spec.ts).

import { existsSync } from "node:fs";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import { publishCommittedOrigin } from "./committedOrigin.ts";
import { expect, test as base } from "./dashboardTest.ts";
import { shortRevision, parts } from "./dashboardPage.ts";
import { launchWaitMs } from "./support/launchWait.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
  type DashboardServer,
} from "./support/dashboardServer.ts";
import {
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import {
  queuedIdentity,
  queuedOriginRepository,
  startOrigin,
  type StartOrigin,
  type StartOriginFixtures,
} from "./support/startOrigin.ts";
import { serveOriginBaseCi } from "./support/serveOriginBaseCi.ts";
import { LaunchDialog } from "./support/launchDialog.ts";
import { expectServedHomesReach } from "./support/fixtureOriginRoute.ts";
import {
  openUntilRead,
  reloadUntilRead,
  untilPageRequestsAnswered,
} from "./pageRequestNotes.ts";
import { nextAcceptedAttemptId } from "./acceptedAttemptPage.ts";
import {
  selectedStoryAction,
  selectedTakenAction,
  pressStoryStart,
  storyStart,
} from "./storyCardControls.ts";
import { settledOutcome } from "./acceptedAttempts.ts";

export const test = base.extend<StartOriginFixtures>({
  originRepository: queuedOriginRepository,
  origin: async ({ originRepository }, use) => {
    const origin = await startOrigin(originRepository);
    await use(origin);
    origin.cleanup();
  },
  dashboard: async ({ dashboardServerInputsReady, github, origin }, use) => {
    await Promise.resolve(dashboardServerInputsReady);
    serveOriginBaseCi(github, origin);
    const server = await startDashboardServer({
      mode: "preview",
      prebuilt: sharedDashboardBuild,
      github,
      machine: origin.machine,
      projectFolders: ["open-dough"],
      launchTimeoutMs: launchWaitMs,
    });
    await use(server);
    await server.close();
  },
});

export const workspaceShown = "~/git/open-dough/.worktrees/story-a";

export const startAction = (card: Locator) => storyStart(card, "execution");

// The selected Taken story's Start execution, which resumes its kept start.
export const keptStartAction = (page: Page) =>
  selectedStoryAction(page, "Start execution");

// Selects the Taken card's story and answers its Dashboard actions' Start
// execution.
export const selectKeptStart = (takenCard: Locator) =>
  selectedTakenAction(takenCard, "Start execution");

// Presses the Taken story's kept Start execution and hands over its launch
// dialog.
export async function pressKeptStart(takenCard: Locator) {
  await (await selectKeptStart(takenCard)).click();
  return new LaunchDialog(takenCard.page(), { workflow: "execution" });
}

// Story B is Taken by another agent and Story A is queued; Story A's refused
// first launch publishes its Take and keeps the start, and once origin shows
// it Taken, the page, reloaded, shows its Taken card.
export async function reachKeptStart(
  page: Page,
  dashboard: DashboardServer,
  origin: StartOrigin,
) {
  await origin.publishTake({
    agent: "Yui",
    story: storyB,
    queued: [storyA],
    mode: "story-branch",
  });
  const before = (await origin.originGit("rev-parse", "main")).trim();
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: before,
    repository: "terryyin/open-dough",
    follows: true,
  });
  expectServedHomesReach(dashboard.github, published.repository, before);
  await openUntilRead(page);
  const { backlog, taken, readRevision } = parts(page);
  const backlogCard = backlog.getByRole("article", { name: "Story A" });
  const takenStoryCard = taken.getByRole("article", { name: "Story A" });
  const otherTakenCard = taken.getByRole("article", { name: "Story B" });
  await expect(backlogCard).toBeVisible();
  await expect(otherTakenCard).toBeVisible();
  await expect(await startAction(otherTakenCard)).toHaveCount(0);

  // The first launch: the start publishes the Take, `claude` refuses.
  dashboard.claudeScenario("refused");
  const acceptance = nextAcceptedAttemptId(page);
  await (await pressStoryStart(backlogCard, "execution")).start();
  const attemptId = await acceptance;
  await settledOutcome(dashboard, attemptId);
  await untilPageRequestsAnswered(page);
  await expect(takenStoryCard.locator(".launch-problem")).toContainText(
    `Launch failed: Claude Code refused to start a session in ${workspaceShown}.`,
    { timeout: launchWaitMs },
  );
  const profile = (await origin.takenProfiles()).find(
    (each) => each["identity"] === queuedIdentity,
  );
  const agent = String(profile?.["agent"]);
  await expect(takenStoryCard.locator(".launch-problem")).toContainText(
    `Taken by ${agent}; no session started. Workspace ${workspaceShown}.`,
  );
  const workspace = path.join(origin.project, ".worktrees", "story-a");
  expect(existsSync(workspace)).toBe(true);

  // Origin shows the story Taken; after a reload its Taken card shows.
  const revision = (await origin.originGit("rev-parse", "main")).trim();
  expectServedHomesReach(dashboard.github, published.repository, revision);
  await reloadUntilRead(page);
  await expect(readRevision).toContainText(shortRevision(revision));
  await expect(takenStoryCard).toBeVisible();
  await expect(backlog.getByRole("article", { name: "Story A" })).toHaveCount(
    0,
  );
  return { takenStoryCard, otherTakenCard, workspace };
}
