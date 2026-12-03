// Shared Board fixture for session-attribution.spec.ts: preparing journey,
// four kept launch records at distinct saved revisions, and settled overview.

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import { publishCommittedOrigin } from "../committedOrigin.ts";
import { sessionEntryShowing, parts } from "../dashboardPage.ts";
import {
  publishPreparingJourney,
  storyC,
  type PreparingJourney,
} from "../preparingJourney.ts";
import { openUntilRead, reloadUntilRead } from "../pageRequestNotes.ts";
import { defaultRepository } from "../publishedOriginBasics.ts";
import { keepLaunchRecords } from "./launchStore.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { DashboardServer } from "./dashboardServer.ts";
import { collectAuthenticatedReads } from "./historicalCreditReads.ts";
import {
  expectServedHomesReach,
  routeServedHomesToPublication,
} from "./fixtureOriginRoute.ts";

export type SessionAttributionFixture = {
  readonly journey: PreparingJourney;
  readonly reused: string;
  readonly unreadableRevision: string;
  readonly authenticatedReads: string[];
  readonly show: (revision: string) => Promise<void>;
  readonly sessionId: string;
  readonly matchingId: string;
  readonly card: Locator;
  readonly original: Locator;
  readonly duplicate: Locator;
};

export async function openSessionAttributionBoard(
  page: Page,
  dashboard: DashboardServer,
  afterGitHubStops: (cleanup: () => void | Promise<void>) => void,
): Promise<SessionAttributionFixture> {
  const journey = await publishPreparingJourney();
  afterGitHubStops(journey.cleanup);
  const reused = await journey.reuseRefiner();
  const unreadableRevision = "ff".repeat(20);
  const authenticatedReads = collectAuthenticatedReads(page);
  const show = async (revision: string) => {
    execFileSync("git", [
      "-C",
      journey.origin,
      "update-ref",
      "refs/heads/main",
      revision,
    ]);
    expectServedHomesReach(dashboard.github, defaultRepository, revision);
    await reloadUntilRead(page);
  };
  const workspace = path.join(
    dashboard.home,
    "git/open-dough/.worktrees/c-refine",
  );
  mkdirSync(workspace, { recursive: true });
  const sessionId = dashboard.claudeListsSession({
    name: storyC,
    cwd: workspace,
    startedAt: Date.now(),
  });
  // Story C's refinements in its preparation workspace: the original asked
  // for Fable; the others for claude-opus-5-5, one whose published revision
  // cannot be read, and one, listed, that completed.
  const refinement = (model: string) =>
    makeMe.aLaunchRecord
      .refining({ identity: "SEED-C#c", title: storyC })
      .requestingModel(model);
  const preparation = {
    workspace,
    branch: "claude/c-refine",
    agent: journey.preparers.refining,
  };
  const published = {
    ...preparation,
    publishedSha: journey.refiningAllocation,
  };
  const record = refinement("Fable")
    .inClaudeSession({ sessionId })
    .onStoryBranch(published)
    .please();
  const unreadable = refinement("claude-opus-5-5")
    .inClaudeSession({ sessionId: "33333333-aaaa-bbbb-cccc-000000000003" })
    .onStoryBranch({ ...preparation, publishedSha: unreadableRevision })
    .please();
  const matchingId = dashboard.claudeListsSession({
    name: storyC,
    cwd: workspace,
    startedAt: Date.now(),
  });
  const matching = refinement("claude-opus-5-5")
    .inClaudeSession({ sessionId: matchingId })
    .onStoryBranch(published)
    .completedWith({ message: "Ready for slice planning" })
    .please();
  keepLaunchRecords(dashboard, [record, unreadable, matching]);
  execFileSync("git", [
    "-C",
    journey.origin,
    "update-ref",
    "refs/heads/main",
    journey.announced,
  ]);
  await publishCommittedOrigin(page, {
    repoDir: journey.origin,
    revision: journey.announced,
    repository: defaultRepository,
    follows: true,
    realHistory: true,
  });
  routeServedHomesToPublication(dashboard.github, defaultRepository);
  expectServedHomesReach(
    dashboard.github,
    defaultRepository,
    journey.announced,
  );
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: storyC });
  return {
    journey,
    reused,
    unreadableRevision,
    authenticatedReads,
    show,
    sessionId,
    matchingId,
    card,
    original: sessionEntryShowing(card, sessionId),
    duplicate: sessionEntryShowing(card, matchingId),
  };
}
