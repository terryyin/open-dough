// The line on a Taken story's card (`./StoryCardLaunches.tsx`) that says this
// dashboard holds no session for the story, so a claim nobody works on here
// is noticed, and names the local worktrees holding that claim. A session
// started elsewhere, or outside the dashboard, is not seen.

import { Fragment } from "react";
import type { LaunchWithState } from "./agentLaunch.ts";
import type { LocalWorkspace } from "./localWorkspace.ts";
import type { storyStartGate } from "./storyStartGate.ts";

export function NoSessionHere({
  sourceId,
  identity,
  taken,
  openSessions,
  gate,
  workspaces,
}: {
  sourceId: string;
  identity: string;
  taken: boolean;
  // The story's sessions not marked done.
  openSessions: readonly LaunchWithState[];
  // Unread until this machine's sessions and launch attempts are read: before
  // that, a session or a startup may exist.
  gate: Pick<
    ReturnType<typeof storyStartGate>,
    "unread" | "startup" | "keepsAny"
  >;
  // This machine's worktrees whose heads hold a story's claim.
  workspaces: readonly LocalWorkspace[];
}) {
  const holdsNone =
    taken &&
    !gate.unread &&
    openSessions.length === 0 &&
    gate.startup === undefined &&
    !gate.keepsAny;
  if (!holdsNone) return null;
  // More than one worktree can hold the claim, and nothing in the answer says
  // which of them is in use.
  const holdingClaim = workspaces.filter(
    (held) => held.source === sourceId && held.identity === identity,
  );
  return (
    <p className="story-card-attention">
      No session here
      {holdingClaim.map(({ workspace, branch }, index) => (
        <Fragment key={workspace}>
          {index === 0 ? ". Claim held in" : ", and in"} workspace{" "}
          <code>{workspace}</code> on branch <code>{branch}</code>
        </Fragment>
      ))}
    </p>
  );
}
