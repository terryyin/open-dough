// The class a Backlog or Taken card carries while one of its ongoing
// sessions reads working (`sessionShown` tone `working`): its border moves in
// that session's workflow color (`./story-card-live-work.css`). Any other
// reading leaves the border still, and the entry shows that state's own cue.
// Page objects share the class name to read that border.

import type { LaunchWithState } from "./agentLaunch.ts";
import { sessionShown } from "./sessionShown.ts";

export const storyCardWorkingClass = "story-card-working";

export function storyCardLiveWorkClass(
  ongoing: readonly LaunchWithState[],
): string | undefined {
  const working = ongoing.find(
    (record) => sessionShown(record).tone === "working",
  );
  return working === undefined
    ? undefined
    : `${storyCardWorkingClass} ${storyCardWorkingClass}-${working.request.workflow}`;
}
