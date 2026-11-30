// Why a story's actions are unavailable while it starts on this machine
// (`./StartupFrame.tsx`): the story's card names what says so, its startup
// status, and every action button in a protected frame, on the card or among
// the selected story's actions, takes that as part of its accessible
// description, so a disabled action and its reason are found together by
// keyboard and screen-reader navigation. Outside a protected frame, as in
// Recently done, nothing is added.

import { createContext, useContext } from "react";

const ProtectedFrame = createContext<string | undefined>(undefined);

// Provides the id of the protected frame's reason, or nothing while the
// frame is not protected.
export const ProtectedFrameReason = ProtectedFrame.Provider;

// The id of the reason of the protected frame a control is in, if any.
export function useFrameReason(): string | undefined {
  return useContext(ProtectedFrame);
}

// The ids a button is described by: its own, if any, then the reason of the
// protected frame it is in, if any, each once. Its own may be id lists, as
// `aria-describedby` takes them, that already hold the frame's reason.
export function useFrameDescription(
  ...own: readonly (string | undefined)[]
): string | undefined {
  const reason = useFrameReason();
  const ids = new Set(
    [...own, reason].flatMap((id) => id?.split(" ").filter(Boolean) ?? []),
  );
  return ids.size > 0 ? [...ids].join(" ") : undefined;
}
