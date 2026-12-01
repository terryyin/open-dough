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

function projectCards() {
  let shown: CardSnapshot = { held: false, answer: undefined };
  let readSequence = 0;
  const viewers = new Set<() => void>();
  const show = (next: CardSnapshot) => {
    shown = next;
    for (const viewer of viewers) viewer();
  };
  return {
    snapshot: () => shown,
    subscribe: (viewer: () => void) => {
      viewers.add(viewer);
      return () => {
        viewers.delete(viewer);
      };
    },
    read: (readCards: () => Promise<CiFollowUpAnswer>) => {
      if (shown.held) return;
      const sequence = ++readSequence;
      void readCards().then(
        (answer) => {
          if (sequence === readSequence) show({ held: false, answer });
        },
        () => undefined,
      );
    },
    hold: () => {
      if (shown.held) return;
      readSequence += 1;
      show({ ...shown, held: true });
    },
    receive: (answer: CiFollowUpAnswer) => {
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

// One project answer serves every visible Done card. A stream hold invalidates
// earlier reads and a release restarts the interval with the confirmed cards.
export function useCiFollowUps(project: string): CiFollowUpAnswer | undefined {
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
  const read = useCallback(() => {
    cards.read(() => reads.readCards(project));
  }, [cards, project, reads]);
  useEffect(read, [read]);
  useEffect(() => {
    if (held) return;
    const interval = setInterval(read, checkIntervalMs);
    return () => {
      clearInterval(interval);
    };
  }, [held, read]);
  return answer;
}
