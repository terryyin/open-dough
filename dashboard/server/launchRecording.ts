// Shared durable launch evidence, in the existing machine launch document.
import type { RecordedLaunchRequest } from "../src/launchRequest.ts";
import type {
  FirstInput,
  HostSession,
  LaunchRecord,
} from "../src/launchRecord.ts";
import { sessionKey } from "../src/sessionReference.ts";
import {
  changeSessionRecord,
  keepCreation,
  keepRecord,
  removeCreation,
  replaceKeptSession,
  updateRecord,
} from "./launchRecordStore.ts";
import { launchRecord, type LaunchStartFacts } from "./launchRecord.ts";
import type { ReportedDone } from "./doneMarks.ts";
import type { LandingStores } from "./launchLandingReporting.ts";

export type LaunchRecording = {
  session(session: HostSession, evidence: FirstInput): Promise<void>;
  openingTurnFailed: (explanation: string) => Promise<void>;
  creating(workspace: string, endpoint: string): Promise<void>;
  refused(): Promise<void>;
};
export function launchRecording(
  request: RecordedLaunchRequest,
  began: Date,
  facts: LaunchStartFacts,
  previous: LaunchRecord | undefined,
  doneMarks: ReportedDone,
  stores: LandingStores,
) {
  let retained = previous;
  return {
    get retained() {
      return retained;
    },
    async session(session: HostSession, firstInput: FirstInput) {
      const record: LaunchRecord = {
        ...launchRecord(
          request,
          session,
          facts,
          retained?.launchedAt ?? began.toISOString(),
        ),
        firstInput,
      };
      if (retained === undefined) {
        await keepRecord(request.source, record, doneMarks, stores);
        retained = record;
        return;
      }
      if (sessionKey(retained.session) !== sessionKey(session)) {
        const replaced = await replaceKeptSession(
          request.source,
          retained.session,
          record,
          stores,
        );
        if (replaced === undefined)
          throw new Error("The launch record was deleted.");
        retained = replaced;
        return;
      }
      if (!(await updateRecord(request.source, record, stores)))
        throw new Error("The launch record was deleted.");
      retained = record;
    },
    async openingTurnFailed(explanation: string) {
      const kept = retained;
      if (kept === undefined) return;
      await changeSessionRecord(
        request.source,
        kept.session,
        (record) =>
          record.launchedAt === kept.launchedAt &&
          record.firstInput?.state === "confirmed"
            ? { ...record, firstInput: { ...record.firstInput, explanation } }
            : record,
        undefined,
        stores,
      );
    },
    async creating(workspace: string, endpoint: string) {
      await keepCreation(
        {
          request,
          creation: { workspace, endpoint },
          launchedAt: began.toISOString(),
        },
        stores,
      );
    },
    async refused() {
      await removeCreation(request, stores);
    },
  } satisfies LaunchRecording & { readonly retained: LaunchRecord | undefined };
}
