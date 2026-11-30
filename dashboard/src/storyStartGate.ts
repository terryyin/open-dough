// What gates a story's Starts wherever they show: on its card
// (`./StoryCardLaunches.tsx`) or in the Dashboard actions
// (`./SelectedKeptStart.tsx`). The card renders each reason a gated Start
// names (`./storyReasons.ts`).

import {
  publicationRecordingStopped,
  type LaunchWorkflow,
} from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { storyReasonIds } from "./storyReasons.ts";

export function storyStartGate(
  launches: Pick<
    MachineSessions,
    "storyStartupOf" | "attemptEvidence" | "attemptOf"
  >,
  sourceId: string,
  identity: string,
  hasOpenSession: boolean,
) {
  const ids = storyReasonIds(identity);
  const startup = launches.storyStartupOf(sourceId, identity);
  // No Start before local evidence is read: an earlier startup may be unresolved.
  const unread = startup === undefined && launches.attemptEvidence !== "read";
  return {
    startup,
    unread,
    // A startup, unread evidence or an open session gates every Start.
    blocked: startup !== undefined || unread || hasOpenSession,
    // The reason beside the startup's status that a gated Start names.
    reason: hasOpenSession
      ? ids.sessionOpen
      : unread
        ? ids.evidence
        : undefined,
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
