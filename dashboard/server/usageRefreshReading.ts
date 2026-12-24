// Shared pieces of a host's Refresh reading (./usageRefresh.ts): the batch a
// reading adds, the history cutoff the native readers take, the turns known
// tasks claim in the sessions read (./nativeTaskActivity.ts), and the gaps of
// known sessions, named directly or by the file they cite.
import { knownTaskClaims } from "./nativeTaskActivity.ts";
import type { NativeTaskFact } from "./nativeTaskFacts.ts";
import { usageHistorySince } from "./usageImport.ts";
import type {
  UsageAssociation,
  UsageGap,
  UsageObservation,
  UsageTask,
} from "./usageRecords.ts";
import { canonicalUsageTasks } from "./usageTaskReconciliation.ts";

// The earliest response the usage history keeps, as the native readers' cutoff.
export const since = Date.parse(usageHistorySince);

// What one host's reading adds to the Refresh's batch.
export type HostReading = {
  // The turns known tasks claim in the sessions read (./nativeTaskActivity.ts).
  readonly claims: UsageTask[];
  readonly observations: UsageObservation[];
  readonly associations: UsageAssociation[];
  readonly gaps: UsageGap[];
};

// The gaps of known sessions, named directly or by the file they cite.
export const knownGaps = (
  gaps: readonly UsageGap[],
  known: (sessionId: string | undefined) => boolean,
  containing: (file: string) => string,
) =>
  gaps.filter(
    (gap) =>
      known(gap.sessionId) ||
      (gap.source?.kind === "native" && known(containing(gap.source.file))),
  );

export const taskSessions = (
  tasks: readonly UsageTask[],
  host: UsageTask["host"],
) =>
  new Set(
    tasks.filter((task) => task.host === host).map((task) => task.sessionId),
  );

// The turns known tasks claim in the facts read, and the tasks merged with
// them that the reading's responses are assigned against.
export function claimedTasks(
  facts: readonly NativeTaskFact[],
  tasks: readonly UsageTask[],
) {
  const claims = knownTaskClaims(facts, tasks);
  return { claims, claimed: canonicalUsageTasks([...tasks, ...claims]) };
}
