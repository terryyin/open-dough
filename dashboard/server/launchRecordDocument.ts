// Every Dashboard on this machine shares the launch records in
// `~/.open-dough/dashboard/agent-launches.json`, grouped by catalog project id.
// Hosted outcome evidence is also kept beside the records so an older
// Dashboard can rewrite the main document without dropping that evidence.
// Open records are kept regardless of their launch time. Finished records
// older than `launchRetentionDays` move into launch history on the next write
// once that history holds them. The documents are replaced atomically and
// moved aside when unreadable as `./machineJsonStore.ts` describes.

import { z } from "zod";
import { creationSchema } from "../src/launchCreation.ts";
import { launchRecordSchema, type LaunchRecord } from "../src/agentLaunch.ts";
import { sessionKey } from "../src/sessionReference.ts";
import {
  appendLaunchHistory,
  type LaunchHistoryEntry,
} from "./launchHistory.ts";
import {
  leaveMachineJson,
  readMachineJson,
  replaceMachineJson,
  type MachineJsonStore,
} from "./machineJsonStore.ts";
import { machineDashboardDirectory, machineDocumentAt } from "./machineHome.ts";
import {
  newlyDeliveredEntries,
  notifyRecordsDelivered,
} from "./launchRecordDelivery.ts";
import { withinRetention } from "./launchRecordRetention.ts";
import { launchRecordsDocumentName } from "./launchRecordPaths.ts";
import { prepareReadyHandoffUpdate } from "./readySessionHandoffs.ts";
import {
  restoreHostedOutcomeEvidence,
  stageHostedOutcomeEvidence,
} from "./launchRecordHostedOutcomes.ts";

const storeSchema = z.record(
  z.string(),
  z.array(z.union([launchRecordSchema, creationSchema])),
);

type StoredRecords = z.infer<typeof storeSchema>;

type LeavingRecord = {
  readonly project: string;
  readonly record: LaunchRecord;
};

// `home` names the machine whose document a caller reads; absent, this one.
function launchStore(home?: string): MachineJsonStore<StoredRecords> {
  return {
    file: machineDocumentAt(launchRecordsDocumentName, home),
    schema: storeSchema,
    empty: {},
  };
}

// Reads the shared launch records without changing retained evidence.
export async function readStoredRecords(home?: string) {
  const read = await readMachineJson(launchStore(home));
  return read.kind === "unreadable"
    ? read
    : {
        ...read,
        document: await restoreHostedOutcomeEvidence(
          read.document,
          machineDashboardDirectory(home),
        ),
      };
}

// Creation entries describe work to resume. Recovery only retains launches
// that already have native session identities.
export async function launchRecordsForBackup(
  bytes: Buffer,
  sourceDirectory: string,
): Promise<Record<string, LaunchRecord[]>> {
  const records = await restoreHostedOutcomeEvidence(
    storeSchema.parse(JSON.parse(bytes.toString("utf8"))),
    sourceDirectory,
  );
  return Object.fromEntries(
    Object.entries(records).map(([project, entries]) => [
      project,
      entries.filter((entry) => "session" in entry),
    ]),
  );
}

// Session records a retention drop removed, surfaced to the listener the
// launch boundary installs (`./launchRecordRemoval.ts`), which retires
// each record's host-local state through the same dispatch an explicit
// record deletion uses. This store names no host: it only reports which
// records it dropped, and only once the rewrite that dropped them has
// actually landed -- a write left as it is or one that fails drops
// nothing, so no state is retired before its record is gone.
export type RecordsDroppedByRetention = (
  records: readonly LaunchRecord[],
) => Promise<void>;

let recordsDroppedByRetention: RecordsDroppedByRetention | undefined;

export function onRecordsDroppedByRetention(
  listener: RecordsDroppedByRetention,
): void {
  recordsDroppedByRetention = listener;
}

export function recordRetention(stored: StoredRecords, now: number) {
  const kept: StoredRecords = {};
  const agedOut: LeavingRecord[] = [];
  for (const [id, records] of Object.entries(stored)) {
    const retained = withinRetention(records, now);
    for (const record of records) {
      if ("session" in record && !retained.includes(record)) {
        agedOut.push({ project: id, record });
      }
    }
    if (retained.length > 0) {
      kept[id] = retained;
    }
  }
  return { kept, agedOut };
}

function sessionEntries(stored: StoredRecords): LeavingRecord[] {
  const entries: LeavingRecord[] = [];
  for (const [project, records] of Object.entries(stored)) {
    for (const record of records) {
      if ("session" in record) entries.push({ project, record });
    }
  }
  return entries;
}

function sessionEntryKey({ project, record }: LeavingRecord): string {
  return `${project}\0${sessionKey(record.session)}`;
}

function presentKeys(stored: StoredRecords): Set<string> {
  return new Set(sessionEntries(stored).map(sessionEntryKey));
}

function withAgedOutRestored(
  next: StoredRecords,
  agedOut: readonly LeavingRecord[],
): StoredRecords {
  const restored: StoredRecords = { ...next };
  for (const { project, record } of agedOut) {
    restored[project] = [record, ...(restored[project] ?? [])];
  }
  return restored;
}

function historyEntries(
  leaving: readonly LeavingRecord[],
  reason: LaunchHistoryEntry["reason"],
  leftAt: string,
): LaunchHistoryEntry[] {
  return leaving.map(({ project, record }) => ({
    project,
    record,
    leftAt,
    reason,
  }));
}

// Rewrites the kept records with `change` applied to them. Records past
// retention leave for launch history first. `change` may return
// `leaveMachineJson` to leave the file as it is. A session key `change`
// drops moves into history as `removed`. History is appended before the
// document replaces; when retention history cannot be written, aged-out
// records stay in the document (still hidden on read) and the write's own
// change still applies. When a removal cannot be recorded in history, the
// write fails and the record stays. Records the rewrite drops by retention
// go to `droppedByRetention`, by default the listener the boundary installed.
export async function replaceRecords(
  change: (
    kept: StoredRecords,
  ) =>
    | StoredRecords
    | typeof leaveMachineJson
    | Promise<StoredRecords | typeof leaveMachineJson>,
  droppedByRetention:
    RecordsDroppedByRetention | undefined = recordsDroppedByRetention,
): Promise<void> {
  const outcome: {
    dropped: LaunchRecord[];
    delivered: LeavingRecord[];
    leftAsIs: boolean;
  } = {
    dropped: [],
    delivered: [],
    leftAsIs: false,
  };
  let publishHandoffs: (() => Promise<void>) | undefined;
  await replaceMachineJson(
    launchStore(),
    async (stored) => {
      const now = Date.now();
      const leftAt = new Date(now).toISOString();
      outcome.dropped = [];
      outcome.delivered = [];
      const current = await restoreHostedOutcomeEvidence(stored);
      const { kept, agedOut } = recordRetention(current, now);
      const next = await change(kept);
      outcome.leftAsIs = next === leaveMachineJson;
      if (next === leaveMachineJson) return leaveMachineJson;

      outcome.delivered = newlyDeliveredEntries(
        sessionEntries(kept),
        sessionEntries(next),
      );

      const nextKeys = presentKeys(next);
      const removed = sessionEntries(kept).filter(
        (entry) => !nextKeys.has(sessionEntryKey(entry)),
      );

      const toHistory = [
        ...historyEntries(agedOut, "aged-out", leftAt),
        ...historyEntries(removed, "removed", leftAt),
      ];
      let retained = next;
      if (toHistory.length > 0) {
        try {
          await appendLaunchHistory(toHistory);
          outcome.dropped = agedOut.map(({ record }) => record);
        } catch (error) {
          if (removed.length > 0) throw error;
          // Retention-only: keep aged-out in the operational document; the write's
          // change still lands. Host-local retirement waits until they leave.
          retained = withAgedOutRestored(next, agedOut);
        }
      }
      publishHandoffs = await prepareReadyHandoffUpdate(
        sessionEntries(retained).map(({ record }) => record),
      );
      return stageHostedOutcomeEvidence(current, retained);
    },
    async () => publishHandoffs?.(),
  );
  if (!outcome.leftAsIs && outcome.dropped.length > 0) {
    await droppedByRetention?.(outcome.dropped);
  }
  await notifyRecordsDelivered(outcome.leftAsIs, outcome.delivered);
}
