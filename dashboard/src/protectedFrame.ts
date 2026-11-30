// Why a story card's actions are unavailable while its story starts on this
// machine (`./StoryCard.tsx`): the card names what says so, its startup
// status, and every action button in the card's protected frame takes that
// as part of its accessible description, so a disabled action and its
// reason are found together by keyboard and screen-reader navigation.
// Outside a protected frame, as in Recently done, nothing is added. The
// Dashboard action row's actions for the story take the same reason
// (`./SelectedStoryActions.tsx`).

import { createContext, useContext } from "react";
import type { MachineSessions } from "./agentLaunches.ts";
import { storyCardIds } from "./storyCardIds.ts";

const ProtectedFrame = createContext<string | undefined>(undefined);

// The id of what says why the story's actions are unavailable, its card's
// startup status, while the story starts on this machine; otherwise nothing.
export function storyStartupReason(
  launches: Pick<MachineSessions, "storyStartupOf">,
  sourceId: string,
  identity: string,
): string | undefined {
  return launches.storyStartupOf(sourceId, identity) === undefined
    ? undefined
    : storyCardIds(identity).startupStatus;
}

// Provides the id of the protected frame's reason, or nothing while the
// frame is not protected.
export const ProtectedFrameReason = ProtectedFrame.Provider;

// The ids a button is described by: its own, if any, then the reason of the
// protected frame it is in, if any.
export function useFrameDescription(
  ...own: readonly (string | undefined)[]
): string | undefined {
  const reason = useContext(ProtectedFrame);
  const ids = [...own, reason].filter((id) => id !== undefined);
  return ids.length > 0 ? ids.join(" ") : undefined;
}
