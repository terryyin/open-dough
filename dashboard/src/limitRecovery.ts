// How the published observation (`./publishedObservation.ts`) recovers what
// a settled read left unanswered of its latest attempt: GitHub's rate limit
// (`./readingLimit.ts`) withheld of a settled read (`./snapshotRetrieval.ts`),
// or an eligible transient failure of the empty page or of detail on a shown
// snapshot (`./transientRecovery.ts`, `./observationOutcomes.ts`). Once
// recovery is due on a visible page, it reads the ref afresh -- the project
// when nothing is shown, or again beside the shown snapshot. A standing
// GitHub wait takes precedence over a shorter transient backoff and is never
// shortened. A hidden page waits until it is seen again; hiding cancels that
// page's pending recovery timer and outstanding recovery wait without ending
// a shared upstream read, and retains the due time and step so reveal asks
// once when due. Git-backed revision checks and fresh reads continue through
// GitHub's wait. One schedule owns both recoveries.

import { useEffect } from "react";
import type { ObservationOutcomes } from "./observationOutcomes.ts";
import type { Visibility } from "./pageVisibility.ts";
import { useStandingLimit } from "./readingLimit.ts";
import {
  type TransientRecoverySchedule,
  useStandingTransientRecovery,
  useTransientRecoveryDue,
  useTransientRecoveryPending,
} from "./transientRecovery.ts";

const publishedObservation = "published-observation";

// After a settled read: schedule project-local recovery when any question is
// still eligible and unanswered; clear the backoff when none remain.
export function recordSettledOutcomes(
  outcomes: ObservationOutcomes,
  schedule: TransientRecoverySchedule,
): void {
  if (outcomes.hasEligibleUnanswered()) {
    schedule.noteFailure(publishedObservation);
  } else {
    schedule.clearFailure(publishedObservation);
  }
}

// Asks `readAfresh` once recovery is due, says whether revision checks may
// be scheduled, when the visible page next reads on its own, and whether an
// outstanding transient recovery blocks another fresh read.
export function useLimitRecovery({
  withheld,
  readSettled,
  visibility,
  readAfresh,
}: {
  readonly withheld: boolean;
  readonly readSettled: boolean;
  readonly visibility: Visibility;
  readonly readAfresh: () => void;
}): {
  readonly checksMayRun: boolean;
  readonly recoversAt: Date | undefined;
  readonly freshReadBlocked: boolean;
  readonly limitedUntil: Date | undefined;
} {
  const standingLimit = useStandingLimit();
  const limitStands = standingLimit !== undefined;
  const transientUntil = useStandingTransientRecovery();
  const transientPending = useTransientRecoveryPending(publishedObservation);
  const limitRecoveryDue =
    withheld && readSettled && !limitStands && visibility !== "hidden";
  const transientDue = useTransientRecoveryDue(
    publishedObservation,
    visibility,
    limitStands,
  );
  const transientRecoveryDue = transientDue && readSettled;
  useEffect(() => {
    if (limitRecoveryDue || transientRecoveryDue) readAfresh();
  }, [limitRecoveryDue, transientRecoveryDue]);
  return {
    // Wait for unresolved transient recovery of an empty page or detail.
    checksMayRun: readSettled && !transientPending,
    recoversAt:
      standingLimit ?? (transientPending ? transientUntil : undefined),
    freshReadBlocked: transientPending,
    limitedUntil: standingLimit,
  };
}
