// The Board's hand-over of a conflicted draft to a session
// (`./BacklogEditor.tsx`): offered only while the draft's last Save, or the
// check after its lost answer, reported a conflict, and starting while the
// page's launch of that conflict is. Once that launch published its task the
// draft is the session's, whether or not the session started. While it may
// have published one, the draft can only be cancelled: a Save could compete
// with the session, or meet a newer conflict and hand it to a second one.

import type { MachineSessions } from "./agentLaunches.ts";
import type { Draft } from "./backlogDraft.ts";
import type { ReorderConflictHandOver } from "./reorderConflictLaunches.ts";
import type { ReorderConflict } from "./reorderConflictRequest.ts";

export type ReorderConflictLaunches = Pick<
  MachineSessions,
  "startReorderConflict" | "reorderConflictHandOverOf"
>;

export type ConflictResolution = {
  readonly handOver: ReorderConflictHandOver | undefined;
  // Absent while the draft is held: its session is starting, or its task may
  // exist.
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
// React updates the controls. A launch that settles without a published task
// gives its draft back.
export function conflictResolution(
  launches: ReorderConflictLaunches,
  project: string,
  draft: Draft | undefined,
  submitted: WeakSet<Draft>,
): ConflictResolution | undefined {
  const conflict = conflictOf(draft);
  if (draft === undefined || conflict === undefined) return undefined;
  const handOver = launches.reorderConflictHandOverOf(project, conflict);
  const held = handOver?.kind === "starting" || handOver?.kind === "unsettled";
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
    handOver,
    start: held
      ? undefined
      : () => {
          void start(draft, conflict);
        },
  };
}
