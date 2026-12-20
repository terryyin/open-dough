import {
  hostedOutcomeBranch,
  hostedOutcomeMarker,
  hostedOutcomeMarkerPath,
  hostedOutcomeReceiptPath,
  parseHostedOutcomeReceipt,
  type HostedOutcomeReceipt,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import type { LaunchRecord } from "../src/agentLaunch.ts";
import { hostedOutcomeReferenceOf } from "../src/hostSession.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { sessionKey } from "../src/sessionReference.ts";
import { replaceRecords } from "./launchRecordDocument.ts";
import { recordTextAt } from "./localPinnedRecords.ts";
import { leaveMachineJson } from "./machineJsonStore.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { verifiedSnapshot } from "./verifiedBranchHistory.ts";

type MatchedReceipt = {
  readonly launch: LaunchRecord;
  readonly receipt: HostedOutcomeReceipt;
};

function increment(counts: Map<string, number>, key: string) {
  counts.set(key, (counts.get(key) ?? 0) + 1);
}

// Duplicate references or threads make the binding ambiguous even when
// only one of their records is waiting for an outcome.
function unsettledBindings(records: readonly LaunchRecord[]) {
  const perReference = new Map<string, number>();
  const perThread = new Map<string, number>();
  for (const record of records) {
    increment(perThread, sessionKey(record.session));
    const reference = hostedOutcomeReferenceOf(record.session);
    if (reference !== undefined) increment(perReference, reference);
  }
  const bindings = new Map<string, LaunchRecord>();
  for (const record of records) {
    const reference = hostedOutcomeReferenceOf(record.session);
    if (
      reference !== undefined &&
      record.hostedOutcome === undefined &&
      record.firstInput?.state === "confirmed" &&
      record.request.workflow !== "ad-hoc" &&
      perReference.get(reference) === 1 &&
      perThread.get(sessionKey(record.session)) === 1
    )
      bindings.set(reference, record);
  }
  return bindings;
}

function matchesLaunch(
  receipt: HostedOutcomeReceipt,
  launch: LaunchRecord,
  project: PublishedSource,
): boolean {
  const { request } = launch;
  return (
    receipt.project === project.repository.toLowerCase() &&
    request.source === project.id &&
    request.host === "codex" &&
    request.workflow === receipt.workflow &&
    request.identity === receipt.story &&
    hostedOutcomeReferenceOf(launch.session) === receipt.launch
  );
}

async function publishedReceipts(
  project: PublishedSource,
  launches: readonly LaunchRecord[],
  refresh: ProjectRefresh,
): Promise<MatchedReceipt[]> {
  const matches: MatchedReceipt[] = [];
  const bindings = unsettledBindings(launches);
  if (bindings.size === 0) return matches;

  const signal = AbortSignal.timeout(5_000);
  try {
    const snapshot = await verifiedSnapshot(project, refresh, signal, {
      required: [hostedOutcomeBranch],
    });
    const revision = snapshot?.head(hostedOutcomeBranch);
    if (revision === null || revision === undefined) return matches;
    const marker = await recordTextAt(
      project,
      revision,
      hostedOutcomeMarkerPath,
      signal,
    );
    if (marker !== hostedOutcomeMarker(project.repository.toLowerCase()))
      return matches;

    await Promise.all(
      Array.from(bindings, async ([reference, launch]) => {
        try {
          const text = await recordTextAt(
            project,
            revision,
            hostedOutcomeReceiptPath(reference),
            signal,
          );
          const receipt = parseHostedOutcomeReceipt(JSON.parse(text));
          if (receipt !== undefined && matchesLaunch(receipt, launch, project))
            matches.push({ launch, receipt });
        } catch {
          // One unreadable or absent receipt leaves only this launch unknown.
        }
      }),
    );
  } catch {
    // An unavailable published ref leaves the project's stored outcomes alone.
  }
  return matches;
}

// Recheck bindings under the machine store's lock after reading origin.
// Neither a removed launch nor a late conflicting result becomes evidence.
export async function settleHostedOutcomes(
  projects: readonly PublishedSource[],
  kept: ReadonlyMap<string, readonly LaunchRecord[]>,
  refresh: ProjectRefresh,
): Promise<boolean> {
  const observed = await Promise.all(
    projects.map(async (project) => {
      const matches = await publishedReceipts(
        project,
        kept.get(project.id) ?? [],
        refresh,
      );
      return { project, matches };
    }),
  );
  const candidates = observed.filter(({ matches }) => matches.length > 0);
  if (candidates.length === 0) return false;

  try {
    await replaceRecords((latest) => {
      const next = { ...latest };
      let changed = false;
      for (const { project, matches } of candidates) {
        const records = latest[project.id] ?? [];
        const bindings = unsettledBindings(
          records.filter((record) => "session" in record),
        );
        const updates = new Map<LaunchRecord, HostedOutcomeReceipt>();
        for (const { launch, receipt } of matches) {
          const current = bindings.get(receipt.launch);
          if (
            current !== undefined &&
            current.launchedAt === launch.launchedAt &&
            sessionKey(current.session) === sessionKey(launch.session) &&
            matchesLaunch(receipt, current, project)
          )
            updates.set(current, receipt);
        }
        if (updates.size === 0) continue;
        changed = true;
        next[project.id] = records.map((record) => {
          const receipt = "session" in record ? updates.get(record) : undefined;
          if (receipt === undefined) return record;
          const { outcome, observedAt } = receipt;
          return { ...record, hostedOutcome: { outcome, observedAt } };
        });
      }
      return changed ? next : leaveMachineJson;
    });
    return true;
  } catch {
    // Do not display an outcome that the machine could not retain.
    return false;
  }
}
