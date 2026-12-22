// The Board's hand-over of a conflicted draft to a session
// (`./BacklogEditor.tsx`): offered only while the draft's last Save, or the
// check after its lost answer, reported a conflict, and starting while the
// page's launch of that conflict is.

import type { MachineSessions } from "./agentLaunches.ts";
import type { Draft } from "./backlogDraft.ts";
import type { ReorderConflict } from "./reorderConflictRequest.ts";

export type ReorderConflictLaunches = Pick<
  MachineSessions,
  "startReorderConflict" | "reorderConflictAttemptOf"
>;

export type ConflictResolution = {
  readonly starting: boolean;
  // Absent while the session is starting.
  readonly start: (() => void) | undefined;
};

function conflictOf(draft: Draft | undefined): ReorderConflict | undefined {
  if (draft?.publication?.status !== "conflict") return undefined;
  return {
    baseRevision: draft.baseRevision,
    identities: draft.order,
    incoming: draft.publication.incoming,
  };
}

// `submitted` holds the drafts already sent, by Save or to a session, before
// React updates the controls. An answered launch gives its draft back.
export function conflictResolution(
  launches: ReorderConflictLaunches,
  project: string,
  draft: Draft | undefined,
  submitted: WeakSet<Draft>,
): ConflictResolution | undefined {
  const conflict = conflictOf(draft);
  if (draft === undefined || conflict === undefined) return undefined;
  const starting =
    launches.reorderConflictAttemptOf(project, conflict)?.kind === "starting";
  async function start(current: Draft, asked: ReorderConflict) {
    if (submitted.has(current)) return;
    submitted.add(current);
    try {
      await launches.startReorderConflict(project, asked);
    } finally {
      submitted.delete(current);
    }
  }
  return {
    starting,
    start: starting
      ? undefined
      : () => {
          void start(draft, conflict);
        },
  };
}
