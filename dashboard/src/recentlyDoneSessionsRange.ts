// Progressive range for the Sessions sidebar's Recently done section. Separate
// from Board Recently done (`./recentlyDoneRange.ts`): that module owns
// project-specific published stories, ten-entry explicit loading and
// asynchronous story detail reads. Here the page holds the newest Done machine
// records (`./newestDoneSessions.ts`) and their count; scrolling this list
// alone reveals another batch of up to 20, once read, while remembering the
// oldest reached identity so a refresh that admits a newer completion does not
// evict older entries already shown. Collapse, sidebar hide and project changes
// keep the range for the page; reload starts again at the initial 20.
import { useState } from "react";
import {
  recentlyDoneSessionsInitialLimit,
  type LaunchWithState,
} from "./agentLaunch.ts";
import type { NewestDoneSessions } from "./newestDoneSessions.ts";
import { sessionKey } from "./sessionReference.ts";

const batch = recentlyDoneSessionsInitialLimit;

type RecentlyDoneSessionsRange = {
  readonly requested: number;
  readonly oldestReachedKey: string | undefined;
};

const initialRange: RecentlyDoneSessionsRange = {
  requested: recentlyDoneSessionsInitialLimit,
  oldestReachedKey: undefined,
};

// How many of the completion-ordered Done sessions to show for this range.
function shownCount(
  ordered: readonly LaunchWithState[],
  range: RecentlyDoneSessionsRange,
): number {
  let count = Math.min(range.requested, ordered.length);
  if (range.oldestReachedKey !== undefined) {
    const at = ordered.findIndex(
      (record) => sessionKey(record.session) === range.oldestReachedKey,
    );
    if (at >= 0) count = Math.max(count, at + 1);
  }
  return count;
}

const noneRead: NewestDoneSessions = { sessions: [], kept: 0, unlisted: 0 };

export function useRecentlyDoneSessionsRange(
  newest: NewestDoneSessions | undefined,
) {
  const [range, setRange] = useState(initialRange);
  // Whether the developer reached the end and its next batch is yet to show.
  const [asked, setAsked] = useState(false);
  const { sessions, kept, unlisted } = newest ?? noneRead;
  const has = (count: number) => sessions.length >= Math.min(count, kept);
  const shown = shownCount(sessions, range);
  const next = Math.min(shown + batch, kept);
  if (asked && has(next)) {
    setAsked(false);
    const oldest = sessions[next - 1];
    if (shown < kept && oldest !== undefined)
      setRange({
        requested: next,
        oldestReachedKey: sessionKey(oldest.session),
      });
  }
  const reading = newest === undefined || asked || !has(range.requested);
  return {
    // The rows to show; undefined while none of them is read.
    rows: reading && shown === 0 ? undefined : sessions.slice(0, shown),
    // Whether rows the list should show are still being read.
    reading,
    // How many newest Done sessions the list needs read: its rows, and one
    // batch more so that a newer completion pushes none of them out and the
    // next batch is ready.
    needed: Math.max(range.requested, shown) + batch + unlisted,
    revealOlder: () => {
      if (newest !== undefined && shown < kept) setAsked(true);
    },
  };
}
