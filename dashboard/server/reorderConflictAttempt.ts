// One backlog reorder conflict has one task on this machine, whatever host,
// model or effort asks for it again. `./agentLaunchAccept.ts` answers a
// repeat from the attempt found here, and `./launchAttemptConflicts.ts`
// checks again under the attempt lock.

import {
  laterAttempt,
  needsReconciliation,
  type AgentLaunchRequest,
  type AttemptObservation,
} from "../src/agentLaunch.ts";
import { sameReorderConflict } from "../src/reorderConflictRequest.ts";

// Whether the attempt has the conflict's task, or is still making it, so a
// repeat is answered with the attempt as it is.
export const hasConflictTask = (attempt: AttemptObservation): boolean =>
  attempt.running || attempt.publication.kind === "published";

// The project's latest attempt for the request's conflict, unless it settled
// without a task and the developer may try again.
export function reorderConflictAttempt(
  request: AgentLaunchRequest,
  attempts: readonly AttemptObservation[],
): AttemptObservation | undefined {
  if (request.workflow !== "ad-hoc" || request.reorderConflict === undefined)
    return undefined;
  const { source, reorderConflict } = request;
  const latest = attempts
    .filter(
      ({ request: other }) =>
        other.workflow === "ad-hoc" &&
        other.source === source &&
        sameReorderConflict(other.reorderConflict, reorderConflict),
    )
    .reduce<AttemptObservation | undefined>(laterAttempt, undefined);
  return latest !== undefined &&
    (hasConflictTask(latest) || needsReconciliation(latest))
    ? latest
    : undefined;
}
