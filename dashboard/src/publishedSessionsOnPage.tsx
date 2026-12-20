// What the page's views know of the published sessions of the stories they
// show (`./shownPublishedSessions.ts`). Views state a story and learn whether
// its sessions are still being read, so none takes unread ones for none.

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePublishedSessionsRead } from "./pageReads.tsx";
import { usePageVisibility } from "./pageVisibility.ts";
import { currentSessionRecords } from "./publishedSessions.ts";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { useStandingLimit } from "./readingLimit.ts";
import type { UnavailableGap } from "./readWaitBound.ts";
import {
  historyIn,
  useStoryHistoryNeed,
  type SessionHistoryNeeds,
} from "./sessionHistoryNeeds.ts";
import {
  shownPublishedSessions,
  type KnownPublishedSessions,
} from "./shownPublishedSessions.ts";

type OnPage = {
  readonly state: SessionHistoryNeeds["state"];
  // The project whose published work the page shows.
  readonly shownSource: string | undefined;
  readonly known: KnownPublishedSessions;
};

const PublishedSessionsContext = createContext<OnPage | undefined>(undefined);

export function PublishedSessionsOnPage({
  work,
  children,
}: {
  readonly work: PublishedWork | undefined;
  readonly children: ReactNode;
}) {
  const list = usePublishedSessionsRead();
  const [owner] = useState(() => shownPublishedSessions(list));
  const known = useSyncExternalStore(owner.follow, owner.known);
  const limitStands = useStandingLimit() !== undefined;
  const hidden = usePageVisibility().visibility === "hidden";
  // After the views below have stated what the same change made them need.
  useEffect(() => {
    owner.show(work, !limitStands && !hidden);
  }, [
    owner,
    work?.source.id,
    work?.revision,
    work?.retrievedAt,
    limitStands,
    hidden,
  ]);
  const shownSource = work?.source.id;
  const onPage = useMemo(
    () => ({ state: owner.state, shownSource, known }),
    [owner, shownSource, known],
  );
  return (
    <PublishedSessionsContext value={onPage}>
      {children}
    </PublishedSessionsContext>
  );
}

function usePublishedSessionsOnPage(): OnPage {
  const onPage = useContext(PublishedSessionsContext);
  if (onPage === undefined) {
    throw new Error("Published sessions are shown outside their page owner.");
  }
  return onPage;
}

// The project's published sessions as the page has them. Only the project
// whose work the page shows has any read; another's are never awaited.
export function usePublishedSessionsOf(sourceId: string): {
  readonly reading: (identity: string) => boolean;
  // Those of every story read, not only of one view's.
  readonly sessions: readonly PublishedSessionRecord[];
  // Why they could not be read.
  readonly gap: UnavailableGap | undefined;
} {
  const { shownSource, known } = usePublishedSessionsOnPage();
  const shown = shownSource === sourceId;
  const held =
    shown && known.held?.snapshot.source.id === sourceId
      ? known.held
      : undefined;
  const failed =
    shown && known.failed?.snapshot.source.id === sourceId
      ? known.failed
      : undefined;
  return {
    reading: (identity) =>
      shown &&
      [held, failed].every(
        (asked) =>
          historyIn(asked?.history).ofStory(sourceId, identity) === "reading",
      ),
    sessions: currentSessionRecords(held?.sessions ?? [], new Date()),
    gap: failed?.gap,
  };
}

const noStories: readonly string[] = [];

// States the calling view's need for the published sessions of `identities`.
export function usePublishedSessionsNeed(
  sourceId: string,
  identities: readonly string[],
) {
  const { state, shownSource } = usePublishedSessionsOnPage();
  useStoryHistoryNeed(
    { state },
    sourceId,
    shownSource === sourceId ? identities : noStories,
  );
}

// One story's published sessions, for a view that shows that story alone.
export function useStoryPublishedSessions(
  sourceId: string,
  identity: string | undefined,
): {
  readonly reading: boolean;
  readonly sessions: readonly PublishedSessionRecord[];
} {
  usePublishedSessionsNeed(
    sourceId,
    identity === undefined ? noStories : [identity],
  );
  const { reading, sessions } = usePublishedSessionsOf(sourceId);
  return identity === undefined
    ? { reading: false, sessions: [] }
    : {
        reading: reading(identity),
        sessions: sessions.filter(({ story }) => story === identity),
      };
}
