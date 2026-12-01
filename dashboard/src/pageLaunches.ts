// The machine's launches the page owns (`./agentLaunches.ts`), available to
// any control that starts a session or follows the machine's observations
// without threading Board props: a Done story's file Follow up in Review
// changes or Intent (`./StoryAnchoredFollowUp.tsx`), and the banner's Messages
// (`./AutomaticStartMessages.tsx`), which reads again as they settle.

import { createContext, useContext } from "react";
import type { MachineSessions } from "./agentLaunches.ts";

export const LaunchesOnPage = createContext<MachineSessions | undefined>(
  undefined,
);

export function usePageLaunches(): MachineSessions {
  const launches = useContext(LaunchesOnPage);
  if (launches === undefined) {
    throw new Error("A launch control is shown outside the page's launches.");
  }
  return launches;
}
