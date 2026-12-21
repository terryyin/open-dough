// Settling a cloud start whose session stayed unconfirmed by the developer's
// own word that none started, for the launch attempt owner
// (`./launchAttemptOwner.ts`). No listing here names hosted sessions, so
// nothing else settles one. It selects the attempt under the attempt lock as a
// continuation does (`./launchAttemptContinuation.ts`): a start still running,
// being rechecked or already settled is refused, and one whose session this
// machine recorded settles as launched, whatever was confirmed.
import { cloudName } from "../src/cloudStory.ts";
import { isCloudRequest } from "../src/launchRequest.ts";
import type {
  LaunchAttemptRecord,
  VerifiedAnswer,
} from "../src/agentLaunch.ts";
import {
  unknownAttempt,
  unreadableEvidence,
} from "./launchAttemptConflicts.ts";
import { continuationRecord } from "./launchAttemptContinuation.ts";
import type { LaunchMachine } from "./launchPreAcceptance.ts";
import type { OwnedAttempts } from "./ownedAttempts.ts";

const unresolved = (explanation: string): VerifiedAnswer => ({
  kind: "unresolved",
  explanation,
});
const localStart = unresolved(
  "Only a cloud start is settled this way, so this start was left as it was. Recheck or continue it.",
);
const unrecorded = unresolved(
  "This machine's launch evidence could not be written, so this start was left as it was.",
);

function withoutSession(attempt: LaunchAttemptRecord): LaunchAttemptRecord {
  return {
    ...attempt,
    worker: undefined,
    slowSince: undefined,
    outcome: {
      kind: "failed",
      reason: "no-session-confirmed",
      explanation: `You confirmed that no ${cloudName(attempt.request.host)} session started. This dashboard did not check, and did not submit it again.`,
    },
    settledAt: new Date().toISOString(),
  };
}

export async function confirmNoSession(
  owned: OwnedAttempts,
  verifying: ReadonlySet<string>,
  sourceId: string,
  id: string,
  machine: LaunchMachine,
): Promise<VerifiedAnswer> {
  const kept = await machine.attempts.keptAttempts();
  if (kept === undefined) return unresolved(unreadableEvidence.explanation);
  const found = kept.find((attempt) => attempt.id === id);
  if (found === undefined) return unresolved(unknownAttempt.explanation);
  let refusal: VerifiedAnswer | undefined;
  let settled = found;
  try {
    const recorded = await machine.attempts.keepAttemptIf(
      found,
      async (now) => {
        const selected = continuationRecord(
          owned,
          verifying,
          sourceId,
          id,
          now,
          await machine.readableRecordsByProject(),
        );
        if (!("attempt" in selected)) {
          refusal = unresolved(selected.explanation);
          return false;
        }
        if (!isCloudRequest(selected.attempt.request)) {
          refusal = localStart;
          return false;
        }
        settled = selected.ownLaunch
          ? selected.attempt
          : withoutSession(selected.attempt);
        return settled;
      },
    );
    if (!recorded) return refusal ?? unrecorded;
  } catch {
    return unrecorded;
  }
  owned.release(id);
  return { kind: "settled", attempt: owned.observed(settled) };
}
