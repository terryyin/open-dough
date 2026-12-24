// GraphBuild's Refresh reading (./usageRefresh.ts): persisted session
// usage.json for known dashboard launches, including worker turns the host
// records on that session. It reuses the importer's collection
// (./cursorUsage.ts) and coverage (./cursorUsageCoverage.ts). Collection
// already walks only known GraphBuild sessions (`knownCursorSessions`, the
// GraphBuild form of ./usageRecords.ts `taskSessions`). Each recorded turn
// counts once through the store's contribution replacement. Unrelated
// GraphBuild sessions stay unread. Refresh rereads every known session so
// replaced contributions keep recomputed coverage gaps.
import { collectCursorSessionUsage, cursorAssociation } from "./cursorUsage.ts";
import { cursorUsageCoverage } from "./cursorUsageCoverage.ts";
import type { UsageObservation, UsageTask } from "./usageRecords.ts";
import { since, type HostReading } from "./usageRefreshReading.ts";

export async function cursorReading(
  sessionRoots: readonly string[],
  transcriptRoots: readonly string[],
  tasks: UsageTask[],
): Promise<HostReading> {
  const gaps: HostReading["gaps"] = [];
  const observations = new Map<string, UsageObservation>();
  await collectCursorSessionUsage(
    sessionRoots,
    tasks,
    since,
    gaps,
    observations,
  );
  const responses = [...observations.values()];
  return {
    claims: [],
    observations: responses,
    associations: responses.map((observation) =>
      cursorAssociation(observation, tasks),
    ),
    gaps: [
      ...gaps,
      ...(await cursorUsageCoverage(
        transcriptRoots,
        sessionRoots,
        tasks,
        observations,
      )),
    ],
  };
}
