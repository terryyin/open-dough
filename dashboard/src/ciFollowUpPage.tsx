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
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

type CardSnapshot = {
  readonly held: boolean;
  readonly answer: CiFollowUpAnswer | undefined;
};

type ReadCards = () => Promise<CiFollowUpAnswer>;

function projectCards() {
  let shown: CardSnapshot = { held: false, answer: undefined };
  let shownRevision: string | undefined;
  const shownPublications = new Set<string>();
  let readSequence = 0;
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
    void readCards().then(
      (answer) => {
        if (sequence === readSequence && !superseded(answer)) {
          show({ ...shown, answer });
        }
      },
      () => undefined,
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
      if (!shown.held) read(readCards);
    },
    showRevision: (revision: string, readCards: ReadCards) => {
      const previous = shownRevision;
      shownRevision = revision;
      shownPublications.add(revision);
      if (shown.held && previous !== undefined && previous !== revision) {
        read(readCards);
      }
    },
    hold: () => {
      if (shown.held) return;
      readSequence += 1;
      show({ ...shown, held: true });
    },
    receive: (answer: CiFollowUpAnswer) => {
      if (superseded(answer)) return;
      readSequence += 1;
      show({ held: true, answer });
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
): CiFollowUpAnswer | undefined {
  const reads = useCiFollowUpReads();
  const page = useCiFollowUpPage();
  const cards = useMemo(
    () => page?.forProject(project) ?? projectCards(),
    [page, project],
  );
  const { held, answer } = useSyncExternalStore(
    cards.subscribe,
    cards.snapshot,
  );
  const readCards = useCallback(
    () => reads.readCards(project),
    [project, reads],
  );
  const readWhileReleased = useCallback(() => {
    cards.readWhileReleased(readCards);
  }, [cards, readCards]);
  useEffect(readWhileReleased, [readWhileReleased]);
  useEffect(() => {
    cards.showRevision(publishedRevision, readCards);
  }, [cards, publishedRevision, readCards]);
  useEffect(() => {
    if (held) return;
    const interval = setInterval(readWhileReleased, checkIntervalMs);
    return () => {
      clearInterval(interval);
    };
  }, [held, readWhileReleased]);
  return answer;
}
