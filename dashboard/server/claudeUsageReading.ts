// Claude Code's Refresh reading (./usageRefresh.ts): every file of each
// session one of whose files was modified since the last check. A Claude
// session's workers write under its own directory, so the session's files
// hold its whole lineage. It takes those files whole with the importer's own
// reader (./claudeUsage.ts), assigns their responses against the store's
// tasks merged with the current launch records, and keeps only the responses
// and gaps of known tasks' sessions and their workers. Recovering tasks from
// native evidence alone and deciding unrelated projects stay with the
// offline import.
import { claudeUsage } from "./claudeUsage.ts";
import { containingClaudeSession } from "./claudeUsageKeys.ts";
import {
  claudeAssociation,
  claudeCoverage,
  claudeLineage,
} from "./claudeUsageLineage.ts";
import type { NativeTaskFact } from "./nativeTaskFacts.ts";
import { collectResponses } from "./usageReconciliation.ts";
import {
  taskSessions,
  type UsageGap,
  type UsageObservation,
  type UsageTask,
} from "./usageRecords.ts";
import { changedSessions } from "./usageRefreshFiles.ts";
import {
  claimedTasks,
  knownGaps,
  since,
  type HostReading,
} from "./usageRefreshReading.ts";

// A Claude session's workers write under its own directory, so the session's
// files hold its whole lineage.
export async function claudeReading(
  roots: readonly string[],
  cutoff: number,
  tasks: UsageTask[],
): Promise<HostReading> {
  const gaps: UsageGap[] = [];
  const { changed } = await changedSessions(
    roots,
    containingClaudeSession,
    cutoff,
    gaps,
  );
  const lineage = claudeLineage();
  const observations = new Map<string, UsageObservation>();
  const facts: NativeTaskFact[] = [];
  for (const file of changed)
    await collectResponses(
      claudeUsage(file, since, gaps, lineage, (fact) => facts.push(fact)),
      observations,
    );
  const { claims, claimed } = claimedTasks(facts, tasks);
  const launched = taskSessions(tasks, "claude");
  const known = (sessionId: string | undefined) =>
    sessionId !== undefined && launched.has(sessionId);
  const resolved = [...observations.values()]
    .filter((observation) => known(observation.sessionId))
    .map((observation) => claudeAssociation(observation, claimed, lineage));
  return {
    claims,
    observations: resolved.map(({ observation }) => observation),
    associations: resolved.map(({ association }) => association),
    gaps: knownGaps(
      [...gaps, ...claudeCoverage(lineage)],
      known,
      containingClaudeSession,
    ),
  };
}
