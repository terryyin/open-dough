import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CiFollowUpAnswer } from "./ciFollowUp.ts";
import { useCiFollowUpReads } from "./pageReads.tsx";
import { withinReadWait } from "./readWaitBound.ts";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

type CardSnapshot = {
  // A valid stream cards answer, including an empty set, takes over reads.
  readonly held: boolean;
  readonly answer: CiFollowUpAnswer | undefined;
  // The current cards read failed; confirmed cards stay shown.
  readonly failed: boolean;
};

type ReadCards = (signal: AbortSignal) => Promise<CiFollowUpAnswer>;

// The page's cards reads never depart; only the shared wait bound ends them.
const pageStaysOpen = new AbortController().signal;

// A read still unanswered at the shared wait bound fails, even when its
// source ignores the aborted signal.
const boundedRead = (readCards: ReadCards) =>
  withinReadWait(
    pageStaysOpen,
    (bound) =>
      new Promise<CiFollowUpAnswer>((resolve, reject) => {
        bound.addEventListener(
          "abort",
          () => {
            reject(new Error("The cards read passed its wait bound."));
          },
          { once: true },
        );
        readCards(bound).then(resolve, reject);
      }),
  );

function projectCards() {
  let shown: CardSnapshot = { held: false, answer: undefined, failed: false };
  let shownRevision: string | undefined;
  const shownPublications = new Set<string>();
  let readSequence = 0;
  // A slow read settles across ticks for the publication it was asked for.
  let pending: { sequence: number; revision: string | undefined } | undefined;
  const viewers = new Set<() => void>();
  const show = (next: CardSnapshot) => {
    shown = next;
    for (const viewer of viewers) viewer();
  };
  // An unmarked or not-yet-shown revision has no known order on this page.
  const superseded = ({ publishedRevision }: CiFollowUpAnswer) =>
    publishedRevision !== undefined &&
    publishedRevision !== shownRevision &&
    shownPublications.has(publishedRevision);
  const read = (readCards: ReadCards) => {
    const sequence = ++readSequence;
    pending = { sequence, revision: shownRevision };
    const settle = () => {
      if (pending?.sequence === sequence) pending = undefined;
      return sequence === readSequence;
    };
    void boundedRead(readCards).then(
      (answer) => {
        if (settle() && !superseded(answer)) {
          show({ ...shown, answer, failed: false });
        }
      },
      () => {
        if (settle()) show({ ...shown, failed: true });
      },
    );
  };
  return {
    snapshot: () => shown,
    subscribe: (viewer: () => void) => {
      viewers.add(viewer);
      return () => {
        viewers.delete(viewer);
      };
    },
    readWhileReleased: (readCards: ReadCards) => {
      if (shown.held) return;
      if (pending !== undefined && pending.revision === shownRevision) return;
      read(readCards);
    },
    showRevision: (revision: string, readCards: ReadCards) => {
      const previous = shownRevision;
      shownRevision = revision;
      shownPublications.add(revision);
      if (shown.held && previous !== undefined && previous !== revision) {
        read(readCards);
      }
    },
    receive: (answer: CiFollowUpAnswer) => {
      if (superseded(answer)) return;
      readSequence += 1;
      pending = undefined;
      show({ held: true, answer, failed: false });
    },
    release: () => {
      if (shown.held) show({ ...shown, held: false });
    },
  };
}

function pageCards() {
  const projects = new Map<string, ReturnType<typeof projectCards>>();
  return {
    forProject: (project: string) => {
      const stored = projects.get(project);
      if (stored !== undefined) return stored;
      const cards = projectCards();
      projects.set(project, cards);
      return cards;
    },
  };
}

const CiFollowUpPage = createContext<ReturnType<typeof pageCards> | undefined>(
  undefined,
);

export function CiFollowUpsOnPage({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [page] = useState(pageCards);
  return (
    <CiFollowUpPage.Provider value={page}>{children}</CiFollowUpPage.Provider>
  );
}

export function useCiFollowUpPage() {
  return useContext(CiFollowUpPage);
}

// One project answer serves every visible Done card. On the held stream,
// only a different displayed publication asks for another read.
export function useCiFollowUps(
  project: string,
  publishedRevision: string,
): Pick<CardSnapshot, "answer" | "failed"> {
  const reads = useCiFollowUpReads();
  const page = useCiFollowUpPage();
  const cards = useMemo(
    () => page?.forProject(project) ?? projectCards(),
    [page, project],
  );
  const { held, answer, failed } = useSyncExternalStore(
    cards.subscribe,
    cards.snapshot,
  );
  const readCards = useCallback(
    (signal: AbortSignal) => reads.readCards(project, signal),
    [project, reads],
  );
  const readWhileReleased = useCallback(() => {
    cards.readWhileReleased(readCards);
  }, [cards, readCards]);
  useEffect(() => {
    cards.showRevision(publishedRevision, readCards);
  }, [cards, publishedRevision, readCards]);
  useEffect(readWhileReleased, [readWhileReleased]);
  useEffect(() => {
    if (held) return;
    const interval = setInterval(readWhileReleased, checkIntervalMs);
    return () => {
      clearInterval(interval);
    };
  }, [held, readWhileReleased]);
  return { answer, failed };
}
