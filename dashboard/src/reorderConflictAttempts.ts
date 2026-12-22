// Which launch attempts are a backlog reorder conflict's, and whether one
// still has to tell what became of its task.

import { laterAttempt } from "./launchAttemptSelection.ts";
import type { AttemptObservation } from "./launchOutcome.ts";
import type { AgentLaunchRequest } from "./launchRequest.ts";
import {
  sameReorderConflict,
  type ReorderConflict,
} from "./reorderConflictRequest.ts";

export const reorderConflictOf = (
  request: AgentLaunchRequest,
): ReorderConflict | undefined =>
  request.workflow === "ad-hoc" ? request.reorderConflict : undefined;

// The project's latest attempt for the request's conflict, whatever host,
// model or effort it asked for.
export function latestConflictAttempt(
  request: AgentLaunchRequest,
  attempts: readonly AttemptObservation[],
): AttemptObservation | undefined {
  const conflict = reorderConflictOf(request);
  if (conflict === undefined) return undefined;
  return attempts
    .filter(
      ({ request: other }) =>
        other.source === request.source &&
        sameReorderConflict(reorderConflictOf(other), conflict),
    )
    .reduce<AttemptObservation | undefined>(laterAttempt, undefined);
}

// Whether a conflict's attempt does not tell whether it published its task,
// which its continuation still can after it settled.
export const awaitsConflictTask = ({
  request,
  publication,
}: AttemptObservation): boolean =>
  reorderConflictOf(request) !== undefined && publication.kind === "unknown";
