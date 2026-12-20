// The Done history the page's mounted views need. Each view states its need
// while mounted (`useStoryHistoryNeed`) and learns whether it is read
// (`PageSessionHistory`). The page's overview (`./machineOverview.ts`)
// collects the needs into the one history its read names, and judges what is
// read by the history the answer on hold was asked with.

import { useEffect } from "react";
import {
  historyKeysLimit,
  latestLimit,
  storyHistoryKey,
  type SessionHistory,
} from "./sessionHistory.ts";

// The history an overview read asks for: what it names, or every session.
export type AskedHistory = SessionHistory | "whole";

// What the page has of one story's Done sessions.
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

export const storyHistoryIn = (
  asked: AskedHistory | undefined,
  sourceId: string,
  identity: string,
): StoryHistory =>
  asked === "whole" || asked?.keys.has(storyHistoryKey(sourceId, identity))
    ? "read"
    : "reading";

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
};

// States the calling view's need for `identities`' Done sessions while it is
// mounted.
export function useStoryHistoryNeed(
  { state }: Pick<PageSessionHistory, "state">,
  sourceId: string,
  identities: readonly string[],
) {
  const named = JSON.stringify([...new Set(identities)].toSorted());
  useEffect(() => {
    const stories = JSON.parse(named) as readonly string[];
    if (stories.length === 0) return;
    return state({
      keys: new Set(stories.map((story) => storyHistoryKey(sourceId, story))),
      latest: 0,
    });
  }, [state, sourceId, named]);
}
