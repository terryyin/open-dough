// A story's launch handoff, shared by every Start that launches it on this
// page: the start callback and the session that the developer's own launch
// just listed, which takes the keyboard while it still rests on the story's
// card (`./launchHandoff.ts`). The page owns the handoff by story, so it
// outlives the control that started it, until the listed session has taken
// the keyboard; a later mount of that entry leaves the keyboard alone.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { LaunchChoices, LaunchWorkflow } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { WorkEntry } from "./publishedWork.ts";
import type { StartAnswer } from "./useLaunchConfirmation.tsx";
import { keyboardRestsOn } from "./launchHandoff.ts";
import { storyCard } from "./storyCardFocus.ts";
import { sessionKey } from "./sessionReference.ts";

type Handoffs = {
  readonly launchedHere: ReadonlyMap<string, string>;
  readonly hand: (story: string, session: string | undefined) => void;
};

const PageHandoffs = createContext<Handoffs | undefined>(undefined);

export function StoryLaunchHandoffOnPage({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [launchedHere, setLaunchedHere] = useState<ReadonlyMap<string, string>>(
    new Map(),
  );
  const hand = useCallback((story: string, session: string | undefined) => {
    setLaunchedHere((current) => {
      const next = new Map(current);
      if (session === undefined) next.delete(story);
      else next.set(story, session);
      return next;
    });
  }, []);
  return (
    <PageHandoffs.Provider value={{ launchedHere, hand }}>
      {children}
    </PageHandoffs.Provider>
  );
}

export function useStoryLaunchHandoff(
  launches: Pick<MachineSessions, "start">,
  sourceId: string,
  entry: WorkEntry,
  // The keys of the story's sessions its card lists now.
  listed: readonly string[],
): {
  // The session the developer's own launch of this story just listed.
  readonly launchedHere: string | undefined;
  readonly onStart: (
    workflow: LaunchWorkflow,
  ) => (choices: LaunchChoices) => Promise<StartAnswer>;
} {
  const page = useContext(PageHandoffs);
  if (page === undefined) {
    throw new Error("A story's Start is shown outside the page's handoffs.");
  }
  const story = `${sourceId}\n${entry.identity}`;
  const hand = (session: string | undefined) => {
    page.hand(story, session);
  };
  const launchedHere = page.launchedHere.get(story);
  // The listed entry takes the keyboard in its own effect, which runs before
  // this one, so the handoff is spent once its session is listed.
  const spent = launchedHere !== undefined && listed.includes(launchedHere);
  useEffect(() => {
    if (spent) hand(undefined);
  });
  return {
    launchedHere,
    onStart: (workflow) => (choices) =>
      launches.start(sourceId, entry, workflow, choices, (record) => {
        if (keyboardRestsOn(storyCard(entry.identity)))
          hand(sessionKey(record.session));
      }),
  };
}
