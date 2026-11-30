// The one rule that gates a story's Starts, read by its card for the reasons
// it shows (`./StoryCardLaunches.tsx`) and by the Starts it offers
// (`./StoryStarts.tsx`). Open sessions and unread startup evidence gate every
// Start, dependencies a fresh execution. Each unavailable Start is described
// by one of the card's reason elements, whose ids derive from `statusId`.

import type { LaunchWorkflow } from "./agentLaunch.ts";
import {
  publicationRecordingStopped,
  storyCardSessionsOf,
} from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { LaunchOffers } from "./launchOffers.ts";
import type { WorkEntry } from "./publishedWork.ts";

export type StoryStartLaunches = LaunchOffers &
  Pick<MachineSessions, "launched" | "creations" | "rereadOffers"> &
  Pick<MachineSessions, "keptStartOf" | "runningStartOf" | "storyStartupOf"> &
  Pick<MachineSessions, "attemptEvidence" | "attemptOf" | "start">;

export type StoryStartsOf = {
  // The project whose work item the card shows.
  readonly sourceId: string;
  readonly entry: WorkEntry;
  readonly launches: StoryStartLaunches;
  // Backlog offers every workflow; Taken offers only a kept execution.
  readonly offersStart: boolean;
  // Why dependencies make a new execution unavailable (`./startEligibility.ts`).
  readonly dependencyProblem: string | undefined;
  // The id of what says the story's startup, which the card is described by.
  readonly statusId: string;
};

export function startGateOf({
  sourceId,
  entry,
  launches,
  offersStart,
  dependencyProblem,
  statusId,
}: StoryStartsOf) {
  const sessions = storyCardSessionsOf(
    launches.launched,
    sourceId,
    entry.identity,
  );
  const hasOpenSession = sessions.length > 0;
  const keptStart = offersStart
    ? undefined
    : launches.keptStartOf(sourceId, entry.identity, "execution");
  const keptPreparation = offersStart
    ? launches.keptStartOf(sourceId, entry.identity, "refinement")
    : undefined;
  // A one-shot execution publishes no Take, so its kept start stays on the
  // Backlog card.
  const keptOneShot = offersStart
    ? launches.keptStartOf(sourceId, entry.identity, "execution")
    : undefined;
  const startup = launches.storyStartupOf(sourceId, entry.identity);
  const unavailable = startup !== undefined;
  // No Start before local evidence is read: an earlier startup may be unresolved.
  const unoffered = unavailable || launches.attemptEvidence !== "read";
  const unread = !unavailable && unoffered ? `${statusId}-evidence` : undefined;
  const sessionOpenId = `${statusId}-session-open`;
  // Dependencies gate a new execution, not continuation of a kept one-shot.
  const dependencyBlocksStart =
    keptOneShot === undefined && dependencyProblem !== undefined;
  const dependencyId = `${statusId}-dependencies`;
  // Open session and unread evidence gate all Starts; dependencies gate only a
  // fresh Backlog execution. Kept execution shares the first two gates.
  const startBlocked = unoffered || hasOpenSession;
  return {
    sessions,
    hasOpenSession,
    keptStart,
    startup,
    unavailable,
    unread,
    sessionOpenId,
    dependencyBlocksStart,
    dependencyId,
    startBlocked,
    startBlockedReason: hasOpenSession ? sessionOpenId : unread,
    // The kept start a workflow's Start resumes, if any.
    resumesOf: (workflow: LaunchWorkflow) => {
      const kept = workflow === "refinement" ? keptPreparation : keptOneShot;
      return kept === undefined ? {} : { resumes: kept };
    },
    // A startup in need of reconciliation is answered under Startup
    // recovery; a recording stop also keeps its failed answer beside Start.
    attemptOf: (workflow: LaunchWorkflow) => {
      const attempt = startup?.attempt;
      if (
        publicationRecordingStopped(attempt) &&
        attempt.request.workflow === workflow
      )
        return attempt.outcome;
      return startup?.state === "needs-reconciliation"
        ? undefined
        : launches.attemptOf(sourceId, entry.identity, workflow);
    },
    startUnavailable: (workflow: LaunchWorkflow) =>
      startBlocked || (workflow === "execution" && dependencyBlocksStart),
    startUnavailableReason: (workflow: LaunchWorkflow) =>
      hasOpenSession
        ? sessionOpenId
        : workflow === "execution" && dependencyBlocksStart
          ? dependencyId
          : unread,
  };
}
