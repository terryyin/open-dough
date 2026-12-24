// Codex's Refresh reading (./usageRefresh.ts): every file of each session one
// of whose files was modified since the last check, plus the sessions those
// files name as parent or spawned worker, so their lineage resolves as an
// import's would. It takes those files whole with the importer's own reader
// (./codexUsage.ts), assigns their responses against the store's tasks merged
// with the current launch records, and keeps only the responses and gaps of
// known tasks' sessions and their workers. Recovering tasks from native
// evidence alone, deciding unrelated projects, and a Codex spawn that names
// only its worker's agent path stay with the offline import.
import { codexUsage } from "./codexUsage.ts";
import {
  codexAncestry,
  codexAssociation,
  codexCoverage,
  codexLineage,
  containingCodexThread,
  type CodexLineage,
} from "./codexUsageLineage.ts";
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

// The sessions the lineage names, as a parent or a spawned worker, without
// having read them.
function namedSessions(lineage: CodexLineage): string[] {
  return [
    ...[...lineage.sessions.values()].flatMap((session) => session.parents),
    ...lineage.workers.flatMap((worker) => worker.sessionId ?? []),
  ].filter((id) => !lineage.sessions.has(id));
}

export async function codexReading(
  roots: readonly string[],
  cutoff: number,
  tasks: UsageTask[],
): Promise<HostReading> {
  const gaps: UsageGap[] = [];
  const { changed, sessions } = await changedSessions(
    roots,
    containingCodexThread,
    cutoff,
    gaps,
  );
  const lineage = codexLineage();
  const observations = new Map<string, UsageObservation>();
  const read = new Set<string>();
  const facts: NativeTaskFact[] = [];
  for (let pending = changed; pending.length > 0;) {
    for (const file of pending) {
      read.add(file);
      await collectResponses(
        codexUsage(file, since, gaps, lineage, (fact) => facts.push(fact)),
        observations,
      );
    }
    pending = namedSessions(lineage)
      .flatMap((id) => sessions.get(id) ?? [])
      .filter((file) => !read.has(file));
  }
  const { claims, claimed } = claimedTasks(facts, tasks);
  const launched = taskSessions(tasks, "codex");
  const known = (sessionId: string | undefined) =>
    sessionId !== undefined &&
    codexAncestry(sessionId, lineage).sessions.some((id) => launched.has(id));
  const responses = [...observations.values()].filter((observation) =>
    known(observation.sessionId),
  );
  const coverage = codexCoverage({
    ...lineage,
    workers: lineage.workers.filter((worker) => worker.sessionId !== undefined),
  });
  return {
    claims,
    observations: responses,
    associations: responses.map((observation) =>
      codexAssociation(observation, claimed, lineage),
    ),
    gaps: knownGaps([...gaps, ...coverage], known, containingCodexThread),
  };
}
