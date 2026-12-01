// Stream delivery of revision answers for the published observation
// (`./publishedObservation.ts`): while a snapshot is shown, the page is
// visible, the observation chose `"stream"`, and no read is under way, hold
// one typed subscription from the observation reads (`./revisionCheckRead.ts`).
// Each check is reacted to the same way as a polling answer
// (`./revisionAnswer.ts`). Closing the page, hiding it, starting a read,
// losing the slot, or changing the shown revision or watched branches ends
// the subscription. It reopens after the new revision settles. Silence longer
// than the pace plus the read wait bound,
// counted from the last successful answer or from when this observation began,
// is reported as a failed check, including when every open fails
// before answering. The page closes any held subscription itself (so the
// browser does not retry sooner than the pace) and reopens no more often than
// the pace. The first answer after a reopen clears the problem. Wire decoding
// and EventSource stay in the authenticated adapter.

import { useEffect } from "react";
import { readingRefOf, readWaitLimitMs } from "./authenticatedReadRules.ts";
import { ReadProblem } from "./readProblem.ts";
import type { RevisionStreamSubscription } from "./revisionCheckRead.ts";
import {
  reactToRevisionCheck,
  reactToRevisionCheckFailure,
} from "./revisionAnswer.ts";
import {
  checkIntervalMs,
  type RevisionDeliveryAnswers,
} from "./revisionCheckSchedule.ts";

// Allow one check interval plus the shared read wait bound for a Git answer.
// Count from the last successful answer or the start of observation, across
// failed or hung opens.
export const revisionStreamSilenceMs = checkIntervalMs + readWaitLimitMs;

export function useRevisionStreamSchedule({
  subscribeRevision,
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
  const watchKey = JSON.stringify([...watchedHeads]);
  useEffect(() => {
    if (
      delivery !== "stream" ||
      !readSettled ||
      source === undefined ||
      shownRevision === undefined ||
      visibility === "hidden"
    ) {
      return;
    }
    const watched = [...watchedHeads.keys()];
    const reading = readingRefOf(source);
    const handlers = { onChanged, onUnchanged, onBranchesMoved, onFailed };
    let closed = false;
    let subscription: RevisionStreamSubscription | undefined;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    let reopenTimer: ReturnType<typeof setTimeout> | undefined;
    // An attempt that never answered: transport errors reopen at the pace
    // without saying freshness was lost; the silence deadline from the
    // observation start (or last answer) covers that report. An answered
    // stream that then errors reports at once.
    let answered = false;

    const clearSilence = () => {
      if (silenceTimer !== undefined) {
        clearTimeout(silenceTimer);
        silenceTimer = undefined;
      }
    };

    const clearReopen = () => {
      if (reopenTimer !== undefined) {
        clearTimeout(reopenTimer);
        reopenTimer = undefined;
      }
    };

    // Closing an attempt must leave the silence deadline armed: failed or
    // hung opens neither restart nor postpone the bound.
    const stopHolding = () => {
      if (subscription !== undefined) {
        const closing = subscription;
        subscription = undefined;
        closing.close();
      }
    };

    const lostStreamProblem = () =>
      new ReadProblem(
        `The revision stream for ${reading} closed or fell silent, so freshness was lost.`,
      );

    // Arm once per observation; re-arm only on a successful answer or after
    // the deadline fires (so a later hung-but-connected attempt is still
    // closed). open() and ordinary pace reopens must not re-arm.
    const armSilence = () => {
      clearSilence();
      silenceTimer = setTimeout(() => {
        silenceTimer = undefined;
        if (closed) {
          return;
        }
        loseStream(true);
        armSilence();
      }, revisionStreamSilenceMs);
    };

    // Pace reopens leave the silence deadline alone.
    const scheduleReopen = () => {
      if (closed || reopenTimer !== undefined) {
        return;
      }
      reopenTimer = setTimeout(() => {
        reopenTimer = undefined;
        if (closed) {
          return;
        }
        open();
      }, checkIntervalMs);
    };

    const loseStream = (report: boolean) => {
      if (closed) {
        return;
      }
      onDeliveryLost();
      stopHolding();
      if (report) {
        reactToRevisionCheckFailure(lostStreamProblem(), handlers);
      }
      scheduleReopen();
    };

    const open = () => {
      if (closed || subscription !== undefined) {
        return;
      }
      answered = false;
      const next = subscribeRevision(source, shownRevision, watched, {
        onCheck: (check) => {
          if (closed || subscription !== next) {
            return;
          }
          onReceived();
          answered = true;
          armSilence();
          if (
            reactToRevisionCheck(check, watchedHeads, handlers) === "reading"
          ) {
            closed = true;
            clearReopen();
            clearSilence();
            stopHolding();
          }
        },
        onFailure: (error: unknown) => {
          if (closed || subscription !== next) {
            return;
          }
          onReceived();
          if (error instanceof Error && error.name === "AbortError") {
            return;
          }
          // Report a failed answer as a check failure and reopen at the pace.
          answered = true;
          reactToRevisionCheckFailure(error, handlers);
          stopHolding();
          scheduleReopen();
        },
        onLost: () => {
          if (closed || subscription !== next) {
            return;
          }
          // Close ourselves so the browser does not retry sooner than the pace.
          // Report at once when this attempt had answered; unanswered errors
          // leave reporting to the silence deadline.
          loseStream(answered);
        },
      });
      subscription = next;
    };

    armSilence();
    open();
    return () => {
      closed = true;
      clearReopen();
      clearSilence();
      stopHolding();
    };
  }, [
    delivery,
    readSettled,
    shownRevision,
    source,
    subscribeRevision,
    visibility,
    watchKey,
  ]);
}
