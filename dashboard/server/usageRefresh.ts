// Refresh: bring the Codex, Claude Code and GraphBuild usage written since
// the last check (./usageCheck.ts) into the usage store without the
// full-corpus import. Each host's reading (./codexUsageReading.ts,
// ./claudeUsageReading.ts, ./cursorUsageReading.ts) takes the importer's own
// reader for known tasks' sessions, and assigns their responses against the
// store's tasks merged with the current launch records (./usageImport.ts
// `launchCatalog`), each with the native turns the sessions read show it
// claims, as the import derives them, such as a developer reply's
// (./nativeTaskActivity.ts `knownTaskClaims`). This Refresh writes tasks,
// responses, assignments and coverage gaps through the importer's write
// path, under the store's document lock (./usageHistory.ts), which replaces
// the contribution of each session read, so a response read again counts
// once, and leaves the document as it is when nothing in it changes. Once
// the store holds the evidence, the check time is the time the Refresh
// began.
import { claudeReading } from "./claudeUsageReading.ts";
import { codexReading } from "./codexUsageReading.ts";
import { cursorReading } from "./cursorUsageReading.ts";
import { recordUsageCheck, refreshCutoff } from "./usageCheck.ts";
import { writeUsageHistory } from "./usageHistory.ts";
import {
  claudeUsageRoots,
  codexUsageRoots,
  cursorSessionUsageRoots,
  cursorUsageRoots,
  launchCatalog,
} from "./usageImport.ts";
import { canonicalUsageTasks } from "./usageTaskReconciliation.ts";

export type UsageRefreshOptions = {
  readonly home: string;
  readonly store: string;
  readonly codexRoots?: readonly string[];
  readonly claudeRoots?: readonly string[];
  readonly cursorRoots?: readonly string[];
  readonly cursorSessionRoots?: readonly string[];
};

export async function refreshUsageHistory({
  home,
  store,
  codexRoots = codexUsageRoots(home),
  claudeRoots = claudeUsageRoots(home),
  cursorRoots = cursorUsageRoots(home),
  cursorSessionRoots = cursorSessionUsageRoots(home),
}: UsageRefreshOptions): Promise<{ readonly checkedAt: string }> {
  const checkedAt = new Date().toISOString();
  const cutoff = await refreshCutoff(store);
  if (cutoff === undefined)
    throw new Error(
      "No usage history was imported on this machine yet. Import it once before refreshing.",
    );
  const tasks = canonicalUsageTasks([
    ...(await launchCatalog(home, store)).values(),
  ]);
  const readings = [
    await codexReading(codexRoots, cutoff, tasks),
    await claudeReading(claudeRoots, cutoff, tasks),
    await cursorReading(cursorSessionRoots, cursorRoots, tasks),
  ];
  await writeUsageHistory(
    {
      tasks: canonicalUsageTasks([
        ...tasks,
        ...readings.flatMap((reading) => reading.claims),
      ]),
      observations: readings.flatMap((reading) => reading.observations),
      associations: readings.flatMap((reading) => reading.associations),
      gaps: readings.flatMap((reading) => reading.gaps),
    },
    store,
  );
  await recordUsageCheck(store, checkedAt);
  return { checkedAt };
}
