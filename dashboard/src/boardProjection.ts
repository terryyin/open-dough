// The Board's one session placement and Recently done view. The page
// composition owns this so Dashboard actions stay mounted while the Board
// uses that projection. A Board mounted on its own owns the same projection.

import type { MachineSessions } from "./agentLaunches.ts";
import { columnSessionsOf } from "./columnSessions.ts";
import { useStorySelection } from "./pageStorySelection.tsx";
import type { PublishedWork } from "./publishedWork.ts";
import { useRecentlyDone, type RecentlyDoneView } from "./recentlyDoneView.ts";
import { useStoryHistoryNeed } from "./sessionHistoryNeeds.ts";

export type BoardProjection = {
  readonly placed: ReturnType<typeof columnSessionsOf>;
  readonly recent: RecentlyDoneView;
};

// `ready` is false only while the page is still waiting for published work.
// The hook calls stay the same, and nothing is read or paged until it is.
export function useBoardProjection({
  sourceId,
  work,
  launches,
  ready = true,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork;
  readonly launches: MachineSessions;
  readonly ready?: boolean;
}): BoardProjection {
  const unfinishedIdentities = [...work.backlog, ...work.taken].map(
    ({ identity }) => identity,
  );
  // One placement over the retained sessions, so cards show their own Done
  // history as they show their open sessions; the column and Recently done
  // readings wait for the machine's sessions read to answer.
  const { history, doneCounts } = launches;
  useStoryHistoryNeed(history, sourceId, unfinishedIdentities);
  const placed = columnSessionsOf(
    sourceId,
    launches.launched,
    unfinishedIdentities,
    {
      historyOf: (identity) => history.ofStory(sourceId, identity),
      doneCounts,
    },
  );
  const read = launches.records !== undefined;
  const { selectedIdentity } = useStorySelection(sourceId);
  const recent = useRecentlyDone({
    sourceId,
    work,
    creations: launches.creations,
    // Unread until a sessions read for the current project list has ended,
    // and unread while published work has not arrived.
    records:
      ready && launches.sessionsSettled && read
        ? placed.forDoneCards
        : undefined,
    history,
    noneKept: ready && read && placed.noneKept,
    sessionsSettled: ready && launches.sessionsSettled,
    includeIdentity: ready ? selectedIdentity : undefined,
  });
  return { placed, recent };
}
