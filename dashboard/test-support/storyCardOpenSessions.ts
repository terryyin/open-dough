// Sessions already open on the story cards of a paused page, kept in the
// machine's launch store and listed by the synthetic `claude` before the page
// first reads them, so a journey starts with them without replaying Start:
// the attention journeys (../../e2e/sessions/agent-launch-attention.spec.ts
// and ../../e2e/sessions/agent-launch-attention-taken.spec.ts) and the card
// session-state journey
// (../../e2e/sessions/agent-launch-story-card-session-states.spec.ts). The production
// records reader joins the two, so listing failure and recovery stay real.

import type { Page } from "@playwright/test";
import {
  agentAcceptEndpoint,
  agentContinueEndpoint,
  agentReconciledEndpoint,
  agentVerifyEndpoint,
} from "../src/launchOutcome.ts";
import {
  identityA,
  identityB,
} from "../../Distribution/tests/skills/dough-execute-plan/workspace-publication-fixtures.mjs";
import { composeSession } from "./agentTerminalBoundary.ts";
import type { DashboardServer } from "./support/dashboardServer.ts";
import { expect, pausePageClockAt } from "./dashboardTest.ts";
import {
  parts,
  sessionNamedBy,
  storyCardSessionOf,
  workingByCardBorder,
  type SessionReading,
} from "./dashboardPage.ts";
import {
  notRefinedIdentity,
  notRefinedStory,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "./launchJourney.ts";
import { expectSessionShown, watchRecordReads } from "./sessionStatePace.ts";
import { storyWorkflow, type Workflow } from "./storyColumnsPage.ts";
import {
  openQueuedStoryCards,
  queuedStories,
} from "./storyCardSessionListing.ts";
import type { ClaudeSessionChange } from "./support/fakeClaude.ts";

// A Claude session already open and working on a story's card when the page
// opens: the project that keeps it, the story it works on, and its workflow.
export type OpenSession = {
  readonly project: string;
  readonly identity: string;
  readonly title: string;
  readonly workflow: Workflow;
};

// Open Dough's three sessions, each working when the page opens on the
// Backlog: an Execution on the ready and the not-refined story and a
// Refinement on Story A.
export const openDoughWorkingSessions: readonly OpenSession[] = [
  {
    project: "open-dough",
    identity: identityB,
    title: readyStory,
    workflow: "Execution",
  },
  {
    project: "open-dough",
    identity: notRefinedIdentity,
    title: notRefinedStory,
    workflow: "Execution",
  },
  {
    project: "open-dough",
    identity: identityA,
    title: takenStory,
    workflow: "Refinement",
  },
];

// The Start requests a page sends for a launch, from acceptance through
// reconciliation.
const startEndpoints = new Set([
  agentAcceptEndpoint,
  agentContinueEndpoint,
  agentVerifyEndpoint,
  agentReconciledEndpoint,
]);

// Composes the working sessions in order before the page reads the machine.
async function keepOpenSessions(
  dashboard: DashboardServer,
  sessions: readonly OpenSession[],
) {
  const now = Date.now();
  const sessionOf = new Map<string, string>();
  for (const [
    index,
    { project, identity, title, workflow },
  ] of sessions.entries()) {
    const { sessionId } = await composeSession(dashboard, project, {
      identity,
      title,
      workflow: storyWorkflow(workflow),
      startedAt: now - (sessions.length - index) * 1_000,
    });
    sessionOf.set(`${title} ${workflow}`, sessionId);
  }
  return sessionOf;
}

// Opens a paused page on the queued revision (./storyCardSessionListing.ts)
// with `sessions` already open, each Open Dough one shown on its card under
// its own native ID; nothing is started.
export async function openWithOpenSessions(
  page: Page,
  dashboard: DashboardServer,
  columnsJourney: StoryColumnsJourney,
  sessions: readonly OpenSession[] = openDoughWorkingSessions,
) {
  const sessionOf = await keepOpenSessions(dashboard, sessions);
  const startsAsked: string[] = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      startEndpoints.has(new URL(request.url()).pathname)
    )
      startsAsked.push(request.url());
  });
  await pausePageClockAt(page, new Date());
  const { passOnePace } = await watchRecordReads(page);
  const { settled, show, card, action } = await openQueuedStoryCards(
    page,
    columnsJourney,
  );
  const { board, taken } = parts(page);
  const entryOf = (title: string, workflow: Workflow) =>
    storyCardSessionOf(card(title), workflow);
  const shows = (
    title: string,
    workflow: Workflow,
    reading: SessionReading,
    needsAttention: boolean,
  ) => expectSessionShown(entryOf(title, workflow), reading, needsAttention);
  const sessionIdOf = (title: string, workflow: Workflow) =>
    sessionOf.get(`${title} ${workflow}`) ?? "?";
  // The shown card's entry names the session kept for it.
  const expectSameSession = async ({ title, workflow }: OpenSession) => {
    expect(await sessionNamedBy(entryOf(title, workflow))).toBe(
      sessionIdOf(title, workflow),
    );
  };
  const expectOpen = async (session: OpenSession) => {
    await shows(session.title, session.workflow, workingByCardBorder, false);
    await expectSameSession(session);
  };
  const openDough = sessions.filter(({ project }) => project === "open-dough");
  const expectSameSessions = async () => {
    for (const session of openDough) await expectSameSession(session);
  };
  for (const session of openDough) await expectOpen(session);
  // Claude Code lists the story's session in this workflow anew.
  const becomes = (
    title: string,
    workflow: Workflow,
    ...change: [ClaudeSessionChange, string?]
  ) => {
    dashboard.claudeSessionBecomes(sessionIdOf(title, workflow), ...change);
  };
  // No Start was asked and no session launched: every session the journey
  // sees was open before the page.
  const expectNothingStarted = () => {
    expect(startsAsked).toEqual([]);
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
  };
  return {
    passOnePace,
    settled,
    show,
    board,
    taken,
    card,
    action,
    entryOf,
    expectOpen,
    expectSameSessions,
    expectNothingStarted,
    shows,
    becomes,
    queued: queuedStories,
  };
}
