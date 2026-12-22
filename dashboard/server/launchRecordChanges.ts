// Changes to retained launch sessions, including updates from the native lifecycle.
import type { LaunchRecord } from "../src/agentLaunch.ts";
import { hostedOutcomeReferenceOf } from "../src/hostSession.ts";
import { sessionKey, type SessionReference } from "../src/sessionReference.ts";
import {
  branchPinOwner,
  keptBranchEvidence,
} from "../src/sessionBranchResult.ts";
import {
  replaceRecords,
  type RecordsDroppedByRetention,
} from "./launchRecordDocument.ts";
import type { LaunchRecordStore } from "./launchRecordStore.ts";

// Changes one kept session's record by `change`, answering the record as it
// now is, or undefined when no such record is kept any more. Records the
// write drops by retention go to `droppedByRetention` (`replaceRecords`).
export async function changeSessionRecord(
  sourceId: string,
  session: SessionReference,
  change: (record: LaunchRecord) => LaunchRecord | Promise<LaunchRecord>,
  droppedByRetention?: RecordsDroppedByRetention,
  store: Pick<LaunchRecordStore, "replaceRecords"> = { replaceRecords },
): Promise<LaunchRecord | undefined> {
  let changed: LaunchRecord | undefined;
  await store.replaceRecords(async (kept) => {
    const records = kept[sourceId];
    if (records === undefined) return kept;
    return {
      ...kept,
      [sourceId]: await Promise.all(
        records.map(async (record) => {
          if (
            !("session" in record) ||
            sessionKey(record.session) !== sessionKey(session)
          ) {
            return record;
          }
          changed = await change(record);
          return changed;
        }),
      ),
    };
  }, droppedByRetention);
  return changed;
}

// Replaces one kept session's record, matching the previous session key so the
// native conversation id may change (Cursor cannot-load replacement).
export async function replaceKeptSession(
  sourceId: string,
  previous: SessionReference,
  next: LaunchRecord,
  store: Pick<LaunchRecordStore, "replaceRecords"> = { replaceRecords },
): Promise<LaunchRecord | undefined> {
  return changeSessionRecord(
    sourceId,
    previous,
    (record) => ({
      ...next,
      ...keptBranchEvidence(record),
      ...(record.branchEntry !== undefined || record.branchResult !== undefined
        ? { branchEvidenceOwner: branchPinOwner(record) }
        : {}),
      hostedLaunch: record.hostedLaunch ?? next.hostedLaunch,
      landing: record.landing ?? next.landing,
      landingReporting: record.landingReporting ?? next.landingReporting,
      dispositionChangedAt: record.dispositionChangedAt,
      doneAt: record.doneAt,
      doneProblem: record.doneProblem,
    }),
    undefined,
    store,
  );
}

// Lifecycle updates never recreate evidence the developer has deleted.
export async function updateRecord(
  sourceId: string,
  record: LaunchRecord,
  store: Pick<LaunchRecordStore, "replaceRecords"> = { replaceRecords },
): Promise<boolean> {
  let updated = false;
  await store.replaceRecords((kept) => ({
    ...kept,
    [sourceId]: (kept[sourceId] ?? []).map((entry) => {
      if (
        !("session" in entry) ||
        sessionKey(entry.session) !== sessionKey(record.session)
      )
        return entry;
      updated = true;
      const hostedReference = hostedOutcomeReferenceOf(entry.session);
      // Native lifecycle evidence never clears newer local done/reopen intent.
      return {
        ...record,
        completion: entry.completion ?? record.completion,
        ...(hostedReference !== undefined &&
          hostedReference === hostedOutcomeReferenceOf(record.session) &&
          entry.hostedOutcome !== undefined && {
            hostedOutcome: entry.hostedOutcome,
          }),
        returnedToBacklog: entry.returnedToBacklog,
        landing: entry.landing ?? record.landing,
        landingReporting: entry.landingReporting ?? record.landingReporting,
        dispositionChangedAt: entry.dispositionChangedAt,
        doneAt: entry.doneAt,
        doneProblem: entry.doneProblem,
        ...keptBranchEvidence(entry),
        hostedLaunch: entry.hostedLaunch ?? record.hostedLaunch,
        stopUnconfirmed: entry.stopUnconfirmed,
        reportRead: entry.reportRead,
      };
    }),
  }));
  return updated;
}
