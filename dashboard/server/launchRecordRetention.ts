import type { CreationRecord } from "../src/launchCreation.ts";
import { launchRetentionDays, type LaunchRecord } from "../src/launchRecord.ts";
import { sessionFinishedAt } from "../src/hostedOutcome.ts";

const retentionMs = launchRetentionDays * 24 * 60 * 60 * 1000;

// Creation records and open launches stay. Finished launches expire after their
// retention window.
export function withinRetention<Entry extends LaunchRecord | CreationRecord>(
  records: readonly Entry[],
  now: number,
): Entry[] {
  return records.filter((record) => {
    if (!("session" in record)) return true;
    const finishedAt = sessionFinishedAt(record);
    return (
      finishedAt === undefined || now - Date.parse(finishedAt) <= retentionMs
    );
  });
}
