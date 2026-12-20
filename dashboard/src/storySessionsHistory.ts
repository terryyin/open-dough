// Whether the page has read the sessions of the one story Intent shows or
// Follow up follows (`./storySessions.ts`): its published sessions, and the
// Done ones kept here. Besides the story's own, those are the ones reporting
// as its published sessions, since some of them were launched under another
// story.

import { usePageLaunches } from "./pageLaunches.ts";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import { useStoryPublishedSessions } from "./publishedSessionsOnPage.tsx";
import { referenceHistoryKey, storyHistoryKey } from "./sessionHistory.ts";
import { useHistoryNeed, type StoryHistory } from "./sessionHistoryNeeds.ts";

export type StorySessionsHistory = {
  // The story's published sessions and those launched under it here.
  readonly story: StoryHistory;
  readonly published: readonly PublishedSessionRecord[];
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
  const published = useStoryPublishedSessions(sourceId, identity);
  const references = published.sessions.map(({ sessionId }) => sessionId);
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
      identity === undefined || published.reading
        ? "reading"
        : history.ofStory(sourceId, identity),
    published: published.sessions,
    unread: new Set(
      references.filter(
        (each) => history.ofReference(sourceId, each) === "reading",
      ),
    ),
  };
}
