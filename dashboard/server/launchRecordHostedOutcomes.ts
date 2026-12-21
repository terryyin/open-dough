// Older Dashboard processes rewrite the shared launch document through
// schemas that discard hosted outcome fields. Keep those fields beside it.
import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { z } from "zod";
import type { CreationRecord } from "../src/launchCreation.ts";
import type { LaunchRecord } from "../src/launchRecord.ts";
import { isCodexCloudSession } from "../src/hostSession.ts";
import { hostedOutcomeSchema } from "../src/hostedOutcome.ts";
import { sessionKey } from "../src/sessionReference.ts";
import { machineDashboardDirectory } from "./machineHome.ts";
import {
  leaveMachineJson,
  readMachineJson,
  replaceMachineJson,
  type MachineJsonStore,
} from "./machineJsonStore.ts";

type LaunchEntries = Record<string, (LaunchRecord | CreationRecord)[]>;

const evidenceSchema = z.record(
  z.string(),
  z.object({
    reference: z.uuid(),
    outcome: hostedOutcomeSchema.optional(),
  }),
);
type Evidence = z.infer<typeof evidenceSchema>;

function outcomeStore(
  directory = machineDashboardDirectory(),
): MachineJsonStore<Evidence> {
  return {
    file: path.join(directory, "agent-hosted-outcomes.json"),
    schema: evidenceSchema,
    empty: {},
  };
}

function launchKey(project: string, record: LaunchRecord): string | undefined {
  const { request, session, launchedAt } = record;
  if (
    request.source !== project ||
    request.host !== "codex" ||
    request.workflow === "ad-hoc"
  )
    return undefined;
  return JSON.stringify([
    project,
    sessionKey(session),
    launchedAt,
    request.workflow,
    request.identity,
  ]);
}

function evidenceOf(records: LaunchEntries): Evidence {
  const evidence: Evidence = {};
  for (const [project, entries] of Object.entries(records)) {
    for (const record of entries) {
      if (!("session" in record) || !isCodexCloudSession(record.session))
        continue;
      const key = launchKey(project, record);
      const reference = record.session.hostedOutcomeReference;
      if (key !== undefined && reference !== undefined)
        evidence[key] = {
          reference,
          ...(record.hostedOutcome !== undefined && {
            outcome: record.hostedOutcome,
          }),
        };
    }
  }
  return evidence;
}

function restore(records: LaunchEntries, evidence: Evidence): LaunchEntries {
  if (Object.keys(evidence).length === 0) return records;
  return Object.fromEntries(
    Object.entries(records).map(([project, entries]) => [
      project,
      entries.map((record) => {
        if (!("session" in record) || !isCodexCloudSession(record.session))
          return record;
        const key = launchKey(project, record);
        const saved = key === undefined ? undefined : evidence[key];
        const reference = record.session.hostedOutcomeReference;
        if (
          saved === undefined ||
          (reference !== undefined && reference !== saved.reference)
        )
          return record;
        return {
          ...record,
          session: {
            ...record.session,
            hostedOutcomeReference: saved.reference,
          },
          ...(saved.outcome !== undefined && { hostedOutcome: saved.outcome }),
        };
      }),
    ]),
  );
}

export async function restoreHostedOutcomeEvidence(
  records: LaunchEntries,
  directory?: string,
): Promise<LaunchEntries> {
  const evidence = await readMachineJson(outcomeStore(directory));
  return evidence.kind === "document"
    ? restore(records, evidence.document)
    : records;
}

// Called under the launch document's writer lock before its replacement. Keep
// evidence for both sets of records in case that replacement fails. Orphaned
// evidence does not produce records and leaves on the next successful write.
export async function stageHostedOutcomeEvidence(
  current: LaunchEntries,
  next: LaunchEntries,
): Promise<LaunchEntries> {
  const previous = evidenceOf(current);
  const records = restore(next, previous);
  const expected = { ...previous, ...evidenceOf(records) };
  const store = outcomeStore();
  const read = await readMachineJson(store);
  if (
    read.kind === "document"
      ? isDeepStrictEqual(read.document, expected)
      : Object.keys(expected).length === 0
  )
    return records;
  await replaceMachineJson(store, (latest) =>
    isDeepStrictEqual(latest, expected) ? leaveMachineJson : expected,
  );
  return records;
}
