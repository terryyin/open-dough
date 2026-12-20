// Places the page's destination in Recently done (`./recentlyDoneRange.ts`).

import { useLayoutEffect } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { holdsEntry, type Listed } from "./recentlyDoneListing.ts";
import type { RecentlyDoneRange } from "./recentlyDoneRange.ts";
import { sessionKey } from "./sessionReference.ts";

// Answers the page's destination in this project once the list can place it:
// once the sessions and done catalog have placed its story or session, the
// range extended exactly through its entry, and reached once every entry
// through it is `settled`.
export function useDestinationAnswer({
  range,
  sourceId,
  records,
  sessionsSettled,
  done,
  listed,
  settled,
  awaits,
}: {
  readonly range: RecentlyDoneRange;
  readonly sourceId: string;
  readonly records: readonly LaunchWithState[] | undefined;
  readonly sessionsSettled: boolean;
  readonly done: PublishedWork["done"];
  readonly listed: readonly Listed[];
  readonly settled: (each: Listed) => boolean;
  // Whether a story's Done sessions are still being read.
  readonly awaits: (identity: string) => boolean;
}) {
  const wanted = range.wanted(sourceId);
  useLayoutEffect(() => {
    if (wanted === undefined || !sessionsSettled) return;
    const { id, entry, story } = wanted;
    if (entry.session !== undefined && records === undefined) return;
    if (
      entry.session !== undefined &&
      !records?.some((record) => sessionKey(record.session) === entry.session)
    ) {
      // It may be missing only because its history is still being read.
      if (story === undefined || !awaits(story)) range.settle(id, 0, "absent");
      return;
    }
    if (done === undefined || done.status === "loading") return;
    const at = listed.findIndex((each) => holdsEntry(each, entry));
    if (at < 0) {
      // The catalog alone places a story or a session already read.
      range.settle(id, 0, "absent");
      return;
    }
    const through = listed.slice(0, at + 1);
    range.settle(
      id,
      through.length,
      through.every(settled) ? "reached" : undefined,
    );
  });
}
