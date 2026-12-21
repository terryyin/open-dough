// A continuation settles its own durable session before pre-launch checks.
// Both that answer and readmission select fresh machine evidence under the
// attempt lock, so another server's run or settlement cannot be overwritten.
import type {
  Acceptance,
  AgentLaunchRequest,
  LaunchAttemptRecord,
  LaunchRecord,
} from "../src/agentLaunch.ts";
import {
  notContinued,
  recheckRunning,
  unknownAttempt,
  unreadableEvidence,
  unreadableLaunchRecords,
  unrecordedAcceptance,
  type AttemptRefusal,
  type Unaccepted,
} from "./launchAttemptConflicts.ts";
import { machineLaunch, type LaunchMachine } from "./launchPreAcceptance.ts";
import { pendingInputRecord } from "./launchRecordStore.ts";
import type { OwnedAttempts } from "./ownedAttempts.ts";
import {
  attemptWorkerRunning,
  workedByThisServer,
} from "./launchAttemptWorker.ts";
import { ownLaunchRecord } from "./ownLaunchRecord.ts";

type Continuation = {
  readonly attempt: LaunchAttemptRecord;
  readonly ownLaunch: boolean;
};

export function continuationRecord(
  owned: OwnedAttempts,
  verifying: ReadonlySet<string>,
  sourceId: string,
  id: string,
  attempts: readonly LaunchAttemptRecord[],
  records: ReadonlyMap<string, readonly LaunchRecord[]> | undefined,
): Continuation | AttemptRefusal {
  const found = attempts.find(
    (entry) => entry.id === id && entry.request.source === sourceId,
  );
  if (found === undefined) return unknownAttempt;
  const held = owned.get(id)?.attempt;
  const supersededWorker =
    held?.outcome !== undefined && workedByThisServer(found);
  const machineRunning = !supersededWorker && attemptWorkerRunning(found);
  const projectRecords = records?.get(sourceId) ?? [];
  const unneeded =
    notContinued({ ...found, owned: false, running: machineRunning }) ??
    notContinued(owned.observed(found));
  if (unneeded !== undefined) return unneeded;
  if (verifying.has(id)) return recheckRunning;
  if (records === undefined) return unreadableLaunchRecords;
  let own: LaunchRecord | undefined;
  if (
    found.request.workflow === "ad-hoc" &&
    found.publication.kind !== "published"
  )
    return { attempt: found, ownLaunch: false };
  if (pendingInputRecord(projectRecords, found.request) === undefined)
    own = ownLaunchRecord(records, found);
  return own === undefined
    ? { attempt: found, ownLaunch: false }
    : {
        ownLaunch: true,
        attempt: {
          ...found,
          worker: undefined,
          slowSince: undefined,
          outcome: {
            kind: "launched",
            session: {
              host: own.session.host,
              sessionId: own.session.sessionId,
            },
          },
          settledAt: new Date().toISOString(),
        },
      };
}

export async function continueAttempt(
  owned: OwnedAttempts,
  verifying: ReadonlySet<string>,
  sourceId: string,
  id: string,
  before: (request: AgentLaunchRequest) => Promise<Unaccepted | undefined>,
  admit: (attempt: LaunchAttemptRecord) => Promise<Acceptance>,
  machine: LaunchMachine = machineLaunch,
): Promise<Acceptance> {
  const read = await machine.attempts.keptAttempts();
  if (read === undefined) return unreadableEvidence;
  const found = read.find(
    (entry) => entry.id === id && entry.request.source === sourceId,
  );
  if (found === undefined) return unknownAttempt;
  const observed = owned.observed(found);
  const running = notContinued(observed);
  if (observed.running && running !== undefined) return running;
  if (verifying.has(id)) return recheckRunning;
  let selected: Continuation | AttemptRefusal = {
    attempt: found,
    ownLaunch: false,
  };
  let recorded: boolean;
  try {
    recorded = await machine.attempts.keepAttemptIf(found, async (kept) => {
      selected = continuationRecord(
        owned,
        verifying,
        sourceId,
        id,
        kept,
        await machine.readableRecordsByProject(),
      );
      // No own record leaves the attempt untouched; only readmission may run it.
      return "attempt" in selected && selected.ownLaunch
        ? selected.attempt
        : false;
    });
  } catch {
    return unrecordedAcceptance;
  }
  if (!("attempt" in selected)) return selected;
  if (recorded) {
    owned.release(id);
    return {
      kind: "accepted",
      attempt: owned.observed(selected.attempt),
    };
  }
  const answer = await before(selected.attempt.request);
  return answer ?? admit(selected.attempt);
}
