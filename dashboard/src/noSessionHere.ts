// Whether a Taken story's card (`./StoryCardLaunches.tsx`) says that this
// dashboard holds no session for the story, so a claim nobody works on here
// is noticed. A session started elsewhere, or outside the dashboard, is not
// seen.

import type { LaunchWithState } from "./agentLaunch.ts";
import type { storyStartGate } from "./storyStartGate.ts";

export const noSessionHereNote = "No session here";

export function noSessionHere({
  taken,
  openSessions,
  gate,
}: {
  readonly taken: boolean;
  // The story's sessions not marked done.
  readonly openSessions: readonly LaunchWithState[];
  // Unread until this machine's sessions and launch attempts are read: before
  // that, a session or a startup may exist.
  readonly gate: Pick<
    ReturnType<typeof storyStartGate>,
    "unread" | "startup" | "keepsAny"
  >;
}): boolean {
  return (
    taken &&
    !gate.unread &&
    openSessions.length === 0 &&
    gate.startup === undefined &&
    !gate.keepsAny
  );
}
