// What this page knows of the backlog reorder conflicts it handed to a session
// (`./launchAttempts.ts`), and the fresh read of published work each one's
// task gets once this page sees it published. The edit the session takes over
// ends then (`./backlogConflictResolution.ts`), so the Board needs the newest
// Backlog before the launch settles, when reconciliation
// (`./startupReconciliation.ts`) would ask for it. Each task asks once, unless
// what is shown already lists it.

import { useEffect, useRef } from "react";
import { attemptStory } from "./launchAttemptSelection.ts";
import type {
  AttemptObservation,
  PublicationReceipt,
} from "./launchOutcome.ts";
import {
  acceptedAttempt,
  reorderConflictKey,
  shownAttempt,
  type LatestObservation,
  type LaunchAttempt,
  type PageAttempt,
} from "./pageAttempt.ts";
import type { ReorderConflict } from "./reorderConflictRequest.ts";
import type { PublishedShown, ShownSnapshot } from "./startupReconciliation.ts";

export type ReorderConflictAttempts = {
  // The conflict's launch from this page in flight, or its last failed or
  // uncertain answer.
  reorderConflictAttemptOf: (
    sourceId: string,
    conflict: ReorderConflict,
  ) => LaunchAttempt | undefined;
  // Whether that launch published its task, once accepted and also after it
  // settled.
  reorderConflictPublicationOf: (
    sourceId: string,
    conflict: ReorderConflict,
  ) => PublicationReceipt | undefined;
};

// Whether `shown` is the revision that published the attempt's task, or lists
// the task.
function shows(shown: ShownSnapshot, attempt: AttemptObservation) {
  const { publication } = attempt;
  const task = attemptStory(attempt);
  return (
    (publication.kind === "published" &&
      publication.revision === shown.revision) ||
    (task !== undefined && shown.identities.includes(task))
  );
}

export function useReorderConflictAttempts(
  pages: ReadonlyMap<string, PageAttempt>,
  latest: LatestObservation,
  { shown, reading, readAfresh }: PublishedShown,
): ReorderConflictAttempts {
  const answered = useRef(new Set<string>());
  useEffect(() => {
    if (shown === undefined || reading) return;
    const published = [...pages.values()]
      .flatMap((page) => acceptedAttempt(page, latest) ?? [])
      .filter(
        ({ id, request, publication }) =>
          request.workflow === "ad-hoc" &&
          request.reorderConflict !== undefined &&
          request.source === shown.sourceId &&
          publication.kind === "published" &&
          !answered.current.has(id),
      );
    for (const { id } of published) answered.current.add(id);
    if (published.some((attempt) => !shows(shown, attempt))) readAfresh();
  });

  const pageOf = (sourceId: string, conflict: ReorderConflict) =>
    pages.get(reorderConflictKey(sourceId, conflict));
  return {
    reorderConflictAttemptOf: (sourceId, conflict) =>
      shownAttempt(pageOf(sourceId, conflict), latest),
    reorderConflictPublicationOf: (sourceId, conflict) =>
      acceptedAttempt(pageOf(sourceId, conflict), latest)?.publication,
  };
}
