// Stream delivery of revision answers for the published observation
// (`./publishedObservation.ts`): while a snapshot is shown, the page is
// visible and holds a stream slot, keep one subscription for the project.
// Settled snapshots consume samples relative to their current pin. Silence
// or transport loss closes the subscription and limits reopens to the pace.
// The stream also carries story review states to `reviewDelivery`, released
// whenever the page stops holding it.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { readingRefOf } from "./authenticatedReadRules.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { ReadProblem } from "./readProblem.ts";
import { streamSilenceWatch } from "./revisionStreamSilence.ts";
import type { StoryReviewStatesEvent } from "./storyReviewState.ts";
import type {
  RevisionSample,
  RevisionStreamSubscription,
} from "./revisionCheckRead.ts";
import {
  reactToRevisionCheck,
  reactToRevisionCheckFailure,
} from "./revisionAnswer.ts";
import {
  checkIntervalMs,
  type RevisionDeliveryAnswers,
} from "./revisionCheckSchedule.ts";

export function useRevisionStreamSchedule({
  subscribeRevision,
  source,
  shownRevision,
  shownRefAskedAt,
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
  reviewDelivery,
}: RevisionDeliveryAnswers): void {
  const deliverReviews = useEffectEvent((event: StoryReviewStatesEvent) => {
    reviewDelivery.deliver(event);
  });
  const releaseReviews = useEffectEvent(() => {
    reviewDelivery.release();
  });
  const [settledSource, setSettledSource] = useState<PublishedSource>();
  if (settledSource !== source) {
    if (readSettled && shownRevision !== undefined) setSettledSource(source);
    else if (settledSource !== undefined) setSettledSource(undefined);
  }
  const ready = shownRevision !== undefined && settledSource === source;
  const visible = visibility !== "hidden";
  const readRequested = useRef(false);
  useEffect(() => {
    readRequested.current = false;
  }, [readSettled, source]);

  const openingRevision = useEffectEvent(() => shownRevision);
  const actOn = useEffectEvent(
    (observedSource: PublishedSource, sample: RevisionSample) => {
      if (
        observedSource !== source ||
        !visible ||
        delivery !== "stream" ||
        !readSettled ||
        readRequested.current ||
        shownRevision === undefined ||
        (sample.confirmation !== undefined &&
          shownRefAskedAt !== undefined &&
          sample.confirmation.askedAt < shownRefAskedAt)
      )
        return;
      const confirmation =
        sample.confirmation === undefined
          ? {}
          : { confirmation: sample.confirmation };
      const check =
        sample.revision === shownRevision
          ? { changed: false as const, heads: sample.heads, ...confirmation }
          : {
              changed: true as const,
              revision: sample.revision,
              ...confirmation,
            };
      readRequested.current =
        reactToRevisionCheck(check, watchedHeads, {
          onChanged,
          onUnchanged,
          onBranchesMoved,
        }) === "reading";
    },
  );
  const reportFailure = useEffectEvent(
    (observedSource: PublishedSource, error: unknown) => {
      if (
        observedSource === source &&
        visible &&
        readSettled &&
        !readRequested.current
      )
        reactToRevisionCheckFailure(error, { onFailed });
    },
  );

  useEffect(() => {
    if (delivery !== "stream" || !ready || source === undefined || !visible) {
      return;
    }
    const reading = readingRefOf(source);
    let closed = false;
    let subscription: RevisionStreamSubscription | undefined;
    let reopenTimer: ReturnType<typeof setTimeout> | undefined;
    // An attempt that never answered: transport errors reopen at the pace
    // without saying freshness was lost; the silence deadline from the
    // observation start (or last answer) covers that report. An answered
    // stream that then errors reports at once.
    let answered = false;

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
        releaseReviews();
      }
    };

    const lostStreamProblem = () =>
      new ReadProblem(
        `The revision stream for ${reading} closed or fell silent, so freshness was lost.`,
      );

    // Arm once per observation; re-arm only on a successful answer or after
    // the deadline fires (so a later hung-but-connected attempt is still
    // closed). open() and ordinary pace reopens must not re-arm.
    const silence = streamSilenceWatch(() => {
      if (closed) {
        return;
      }
      loseStream(true);
      silence.arm();
    });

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
        reportFailure(source, lostStreamProblem());
      }
      scheduleReopen();
    };

    const open = () => {
      if (closed || subscription !== undefined) {
        return;
      }
      const revision = openingRevision();
      if (revision === undefined) return;
      answered = false;
      const next = subscribeRevision(source, revision, {
        onSample: (sample) => {
          if (closed || subscription !== next) {
            return;
          }
          onReceived();
          answered = true;
          silence.arm();
          actOn(source, sample);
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
          reportFailure(source, error);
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
        onReviewStates: (event: StoryReviewStatesEvent) => {
          if (!closed && subscription === next) deliverReviews(event);
        },
      });
      subscription = next;
    };

    silence.arm();
    open();
    return () => {
      closed = true;
      clearReopen();
      silence.clear();
      stopHolding();
    };
  }, [delivery, ready, source, subscribeRevision, visible]);
}
