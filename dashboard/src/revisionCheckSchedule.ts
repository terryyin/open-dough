// When the published observation (`./publishedObservation.ts`) asks whether
// the selected project's ref still names the shown snapshot's revision, and
// whether the story branches its progress is read from still name the heads
// shown.
//
// This module is the recurring-check delivery: while a snapshot is shown, the
// page is visible, and no read is under way, ask at a steady pace whether the
// selected project's ref still names its revision; a page seen again asks once
// at once. A failed check or read keeps that pace rather than retrying at once.
// Reaction to each answer — changed, unchanged, moved branches, or failure — lives
// in `./revisionAnswer.ts`, shared with stream delivery
// (`./revisionStreamSchedule.ts`). Any new read,
// a project switch, or hiding the page cancels a pending or outstanding check,
// and its late answer is ignored.

import { useEffect, useState } from "react";
import type { StoryBranchHeads } from "./authenticatedBranchRead.ts";
import type { MachineSessionsNotice } from "./machineSessionsRevision.ts";
import type { Visibility } from "./pageVisibility.ts";
import type { PublishedObservationReadSource } from "./publishedObservationReadSource.ts";
import type { PublishedSource } from "./publishedSource.ts";
import {
  reactToRevisionCheck,
  reactToRevisionCheckFailure,
  type RevisionAnswerHandlers,
} from "./revisionAnswer.ts";
import type { RevisionDelivery } from "./revisionStreamSlot.ts";
import type { ReviewStateDelivery } from "./reviewStateStream.ts";

// How long a shown snapshot waits before asking whether the selected
// project's `main` still names its revision: often enough that newly
// published work appears within 30 seconds, including the read itself.
export const checkIntervalMs = 15_000;

// How long a settled shared observation at that pace (host status, a
// revision-check listing) serves later demand: one second under the
// interval, so a page's own next check is never answered from its previous
// sample or listing while concurrent pages at the pace share one.
export const checkReuseMs = checkIntervalMs - 1_000;

// Shared inputs for check and stream delivery (`./revisionStreamSchedule.ts`).
// Check and subscribe are the same typed observation reads the page supplies.
export type RevisionDeliveryAnswers = RevisionAnswerHandlers &
  Pick<
    PublishedObservationReadSource,
    "checkRevision" | "subscribeRevision"
  > & {
    readonly source: PublishedSource | undefined;
    readonly shownRevision: string | undefined;
    readonly shownRefAskedAt?: string | undefined;
    // The story branches the shown progress is read from, with the heads shown.
    readonly watchedHeads: StoryBranchHeads;
    // Whether a revision answer may act on the latest settled read.
    readonly readSettled: boolean;
    readonly visibility: Visibility;
    // Observation's chosen delivery; only `"check"` asks here.
    readonly delivery: RevisionDelivery;
    readonly onReceived: () => void;
    readonly onDeliveryLost: () => void;
    // Where a held stream delivers story review states.
    readonly reviewDelivery: ReviewStateDelivery;
    readonly onSessionsNotice?:
      ((notice: MachineSessionsNotice) => void) | undefined;
  };

export function useRevisionCheckSchedule({
  checkRevision,
  source,
  shownRevision,
  watchedHeads,
  readSettled,
  visibility,
  delivery,
  onReceived,
  onDeliveryLost,
  onChanged,
  onUnchanged,
  onBranchesMoved,
  onFailed,
}: RevisionDeliveryAnswers): void {
  // The watched branches and heads as one value, so an unchanged watch keeps
  // the schedule as it is.
  const watchKey = JSON.stringify([...watchedHeads]);
  // Each settled check that asked for no read schedules the next one.
  const [checksSettled, setChecksSettled] = useState(0);
  useEffect(() => {
    if (
      delivery !== "check" ||
      !readSettled ||
      source === undefined ||
      shownRevision === undefined ||
      visibility === "hidden"
    ) {
      return;
    }
    const checking = new AbortController();
    const handlers = { onChanged, onUnchanged, onBranchesMoved, onFailed };
    const waiting = setTimeout(
      () => {
        checkRevision(
          source,
          shownRevision,
          [...watchedHeads.keys()],
          checking.signal,
        ).then(
          (check) => {
            if (checking.signal.aborted) {
              return;
            }
            onReceived();
            if (
              reactToRevisionCheck(check, watchedHeads, handlers) === "continue"
            ) {
              setChecksSettled((settled) => settled + 1);
            }
          },
          (error: unknown) => {
            if (checking.signal.aborted) {
              return;
            }
            onDeliveryLost();
            if (reactToRevisionCheckFailure(error, handlers) === "continue") {
              setChecksSettled((settled) => settled + 1);
            }
          },
        );
      },
      visibility === "revealed" ? 0 : checkIntervalMs,
    );
    return () => {
      clearTimeout(waiting);
      checking.abort();
    };
  }, [
    checksSettled,
    delivery,
    readSettled,
    shownRevision,
    source,
    visibility,
    watchKey,
  ]);
}
