// Whether the page has read the Done sessions of the one story Intent shows or
// Follow up follows (`./storySessions.ts`). Besides the story's own, they are
// the ones reporting as its published sessions, since some of those were
// launched under another story.

import { usePageLaunches } from "./pageLaunches.ts";
import { useCurrentPublishedSessions } from "./recentlyDoneShownLinks.ts";
import { referenceHistoryKey, storyHistoryKey } from "./sessionHistory.ts";
import { useHistoryNeed, type StoryHistory } from "./sessionHistoryNeeds.ts";

export type StorySessionsHistory = {
  // The sessions launched under the story.
  readonly story: StoryHistory;
  // The published sessions whose launch here is still being read, by
  // reporting reference.
  readonly unread: ReadonlySet<string>;
};

// States the calling view's need for the story's sessions while it is
// mounted, and answers what is read of them.
export function useStorySessionsHistory(
  sourceId: string,
  identity: string | undefined,
): StorySessionsHistory {
  const { history } = usePageLaunches();
  const published = useCurrentPublishedSessions(sourceId);
  const references =
    identity === undefined
      ? []
      : published
          .filter(({ story }) => story === identity)
          .map(({ sessionId }) => sessionId);
  useHistoryNeed(
    history,
    identity === undefined
      ? []
      : [
          storyHistoryKey(sourceId, identity),
          ...references.map((each) => referenceHistoryKey(sourceId, each)),
        ],
  );
  return {
    story:
      identity === undefined ? "reading" : history.ofStory(sourceId, identity),
    unread: new Set(
      references.filter(
        (each) => history.ofReference(sourceId, each) === "reading",
      ),
    ),
  };
}
