// The newest Done sessions the page has read without a gap, which the Sessions
// sidebar lists (`./RecentlyDoneSessions.tsx`). A session read only for its
// story may be older than ones the page has not read, so it is left out.

import { doneSessionsOf, type LaunchWithState } from "./agentLaunch.ts";

export type NewestDoneSessions = {
  // Those of the configured projects, newest completion first.
  readonly sessions: readonly LaunchWithState[];
  // How many the configured projects keep, read or not.
  readonly kept: number;
  // How many read ones belong to projects no longer configured.
  readonly unlisted: number;
};

export function newestDoneSessions({
  records,
  latest,
  doneCounts,
  configured,
}: {
  // The sessions read of every project.
  readonly records: readonly LaunchWithState[];
  // How many newest Done sessions, over all projects, the read asked for.
  readonly latest: number;
  // How many Done sessions each project keeps.
  readonly doneCounts: Readonly<Record<string, number>>;
  readonly configured: (sourceId: string) => boolean;
}): NewestDoneSessions {
  const newest = (doneSessionsOf(records) ?? []).slice(0, latest);
  const sessions = newest.filter(({ request }) => configured(request.source));
  const total = (counts: readonly (readonly [string, number])[]) =>
    counts.reduce((sum, [, count]) => sum + count, 0);
  const counts = Object.entries(doneCounts);
  return {
    sessions,
    // A read of every one also has what this page changed since its counts.
    kept:
      latest >= total(counts)
        ? sessions.length
        : total(counts.filter(([sourceId]) => configured(sourceId))),
    unlisted: newest.length - sessions.length,
  };
}
