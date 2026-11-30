// A launch from any of a story's Starts tells the story's card which listed
// session to focus while the keyboard rests on the card. The Starts may sit
// outside the card, in the Dashboard action row, so the word goes through the
// document, as a drawer's opening does (`./SidebarDrawer.tsx`).

import { useEffect, useState } from "react";

const storyLaunched = "open-dough-story-launched";
type StoryLaunched = { sourceId: string; identity: string; session: string };

export function announceStoryLaunch(
  sourceId: string,
  identity: string,
  session: string,
) {
  document.dispatchEvent(
    new CustomEvent<StoryLaunched>(storyLaunched, {
      detail: { sourceId, identity, session },
    }),
  );
}

// The session a launch of this story listed while the keyboard rested on
// its card, for the card to focus.
export function useStoryLaunchedHere(sourceId: string, identity: string) {
  const [launchedHere, setLaunchedHere] = useState<string | undefined>();
  useEffect(() => {
    const heard = (event: Event) => {
      const { detail } = event as CustomEvent<StoryLaunched>;
      if (detail.sourceId === sourceId && detail.identity === identity)
        setLaunchedHere(detail.session);
    };
    document.addEventListener(storyLaunched, heard);
    return () => {
      document.removeEventListener(storyLaunched, heard);
    };
  }, [sourceId, identity]);
  return launchedHere;
}
