// The fresh read of published work a reorder conflict's task gets once this
// page sees it published. The edit its session takes over ends then
// (`./backlogConflictResolution.ts`), so the Board needs the newest Backlog
// before the launch settles, when reconciliation
// (`./startupReconciliation.ts`) would ask for it. Each task asks once, unless
// what is shown already lists it.

import { useEffect, useRef } from "react";
import { attemptStory } from "./launchAttemptSelection.ts";
import type { AttemptObservation } from "./launchOutcome.ts";
import {
  acceptedAttempt,
  type LatestObservation,
  type PageAttempt,
} from "./pageAttempt.ts";
import { reorderConflictOf } from "./reorderConflictAttempts.ts";
import type { PublishedShown, ShownSnapshot } from "./startupReconciliation.ts";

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

export function usePublishedConflictRead(
  pages: ReadonlyMap<string, PageAttempt>,
  latest: LatestObservation,
  { shown, reading, readAfresh }: PublishedShown,
) {
  const answered = useRef(new Set<string>());
  useEffect(() => {
    if (shown === undefined || reading) return;
    const published = [...pages.values()]
      .flatMap((page) => acceptedAttempt(page, latest) ?? [])
      .filter(
        ({ id, request, publication }) =>
          reorderConflictOf(request) !== undefined &&
          request.source === shown.sourceId &&
          publication.kind === "published" &&
          !answered.current.has(id),
      );
    for (const { id } of published) answered.current.add(id);
    if (published.some((attempt) => !shows(shown, attempt))) readAfresh();
  });
}
