// What gates a story's Starts in the Dashboard actions
// (`./SelectedBacklogStarts.tsx`, `./SelectedKeptStart.tsx`). The story's card
// (`./StoryCardLaunches.tsx`) renders each reason a gated Start names
// (`./storyReasons.ts`).

import {
  launchWorkflowNames,
  publicationRecordingStopped,
  type LaunchWorkflow,
} from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { storyReasonIds } from "./storyReasons.ts";

export function storyStartGate(
  launches: Pick<
    MachineSessions,
    "storyStartupOf" | "attemptEvidence" | "attemptOf" | "keptStartOf"
  >,
  sourceId: string,
  identity: string,
) {
  const ids = storyReasonIds(identity);
  const startup = launches.storyStartupOf(sourceId, identity);
  // No Start before local evidence is read: an earlier startup may be unresolved.
  const unread = startup === undefined && launches.attemptEvidence !== "read";
  const keeps = (workflow: LaunchWorkflow) =>
    startup === undefined &&
    launches.keptStartOf(sourceId, identity, workflow) !== undefined;
  return {
    startup,
    unread,
    // A startup or unread evidence gates every Start.
    blocked: startup !== undefined || unread,
    // The reason beside the startup's status that a gated Start names.
    reason: unread ? ids.evidence : undefined,
    // Whether this machine keeps the workflow's start with no session from it
    // yet (`keptStartNote`), which is said only while no startup is underway.
    keeps,
    // Whether it keeps one in any workflow.
    keepsAny: launchWorkflowNames.some(keeps),
    // A startup whose publication recording stopped keeps its failed answer
    // beside its Start; another startup in need of reconciliation is
    // answered under Startup recovery.
    attemptOf: (workflow: LaunchWorkflow) => {
      if (
        startup?.workflow === workflow &&
        publicationRecordingStopped(startup.attempt)
      )
        return startup.attempt.outcome;
      return startup?.state === "needs-reconciliation"
        ? undefined
        : launches.attemptOf(sourceId, identity, workflow);
    },
  };
}

// Whether dependencies gate a Backlog story's new execution: they do not gate
// continuing its kept one-shot execution (`dependencyProblem`,
// `./startEligibility.ts`, is undefined for a Taken story).
export function dependencyBlocksStart(
  launches: Pick<MachineSessions, "keptStartOf">,
  sourceId: string,
  entry: WorkEntry,
  dependencyProblem: string | undefined,
) {
  return (
    dependencyProblem !== undefined &&
    launches.keptStartOf(sourceId, entry.identity, "execution") === undefined
  );
}
