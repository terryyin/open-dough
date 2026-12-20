// The Done history the page's mounted views need. Each view states its need
// while mounted (`useHistoryNeed`) and learns whether it is read
// (`PageSessionHistory`). The page's overview (`./machineOverview.ts`)
// collects the needs into the one history its read names, and judges what is
// read by the history the answer on hold was asked with.

import { useEffect } from "react";
import {
  historyKeysLimit,
  latestLimit,
  referenceHistoryKey,
  storyHistoryKey,
  type SessionHistory,
} from "./sessionHistory.ts";

// The history an overview read asks for: what it names, or every session.
export type AskedHistory = SessionHistory | "whole";

// What the page has of one story's Done sessions, or of the one reporting
// under a reference.
export type StoryHistory = "reading" | "read";

export function collectedHistory(
  needs: Iterable<SessionHistory>,
): SessionHistory {
  const all = [...needs];
  const keys = new Set(all.flatMap((need) => [...need.keys]));
  return {
    keys: new Set([...keys].slice(0, historyKeysLimit)),
    latest: Math.min(latestLimit, Math.max(0, ...all.map((n) => n.latest))),
  };
}

// Whether an answer asked with `asked` has everything `needed` names.
export function holdsHistory(
  asked: AskedHistory | undefined,
  needed: AskedHistory,
): boolean {
  if (asked === undefined) return false;
  if (asked === "whole") return true;
  return (
    needed !== "whole" &&
    asked.latest >= needed.latest &&
    [...needed.keys].every((key) => asked.keys.has(key))
  );
}

export type HeldOverview = {
  readonly revision: string | undefined;
  readonly history: AskedHistory;
};

// What the next read names: the answer on hold with its own history while
// that has what is needed, otherwise the needed history and no answer.
export const nextOverviewAsk = (
  held: HeldOverview | undefined,
  needed: AskedHistory,
): HeldOverview =>
  held !== undefined && holdsHistory(held.history, needed)
    ? held
    : { revision: undefined, history: needed };

const keyHistoryIn = (
  asked: AskedHistory | undefined,
  key: string,
): StoryHistory =>
  asked === "whole" || asked?.keys.has(key) ? "read" : "reading";

// What an answer asked with `asked` has, as views read it.
export const historyIn = (
  asked: AskedHistory | undefined,
): Omit<PageSessionHistory, "state"> => ({
  ofStory: (sourceId, identity) =>
    keyHistoryIn(asked, storyHistoryKey(sourceId, identity)),
  ofReference: (sourceId, reference) =>
    keyHistoryIn(asked, referenceHistoryKey(sourceId, reference)),
});

// How many newest Done sessions, over all projects, such an answer has.
export const newestIn = (asked: AskedHistory | undefined): number =>
  asked === "whole" ? Infinity : (asked?.latest ?? 0);

// The page's one collection of stated needs.
export function sessionHistoryNeeds() {
  const needs = new Set<SessionHistory>();
  let onStated: (() => void) | undefined;
  let telling = false;
  return {
    // States `need` until the answered drop is called. The listener hears
    // once of the needs stated together.
    state: (need: SessionHistory) => {
      // Each statement is dropped on its own, also when two views share one.
      const stated = { ...need };
      needs.add(stated);
      if (!telling) {
        telling = true;
        queueMicrotask(() => {
          telling = false;
          onStated?.();
        });
      }
      return () => {
        needs.delete(stated);
      };
    },
    collected: () => collectedHistory(needs),
    listen: (listener: () => void) => {
      onStated = listener;
      return () => {
        onStated = undefined;
      };
    },
  };
}

export type SessionHistoryNeeds = ReturnType<typeof sessionHistoryNeeds>;

// What views know of the page's Done history, and how they state a need.
export type PageSessionHistory = {
  readonly state: SessionHistoryNeeds["state"];
  readonly ofStory: (sourceId: string, identity: string) => StoryHistory;
  readonly ofReference: (sourceId: string, reference: string) => StoryHistory;
};

// States the calling view's need while it is mounted: the Done sessions
// `keys` name and the `latest` newest ones.
export function useHistoryNeed(
  { state }: Pick<PageSessionHistory, "state">,
  keys: readonly string[],
  latest = 0,
) {
  const named = JSON.stringify([...new Set(keys)].toSorted());
  useEffect(() => {
    const needed = new Set(JSON.parse(named) as readonly string[]);
    if (needed.size === 0 && latest === 0) return;
    return state({ keys: needed, latest });
  }, [state, named, latest]);
}

// States the calling view's need for `identities`' Done sessions.
export const useStoryHistoryNeed = (
  history: Pick<PageSessionHistory, "state">,
  sourceId: string,
  identities: readonly string[],
) => {
  useHistoryNeed(
    history,
    identities.map((identity) => storyHistoryKey(sourceId, identity)),
  );
};
