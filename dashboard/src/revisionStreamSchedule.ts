// One subscription for a visible project whenever its settled snapshot can stream.
// Silence and transport loss close the stream and pace reopens.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { readingRefOf, readWaitLimitMs } from "./authenticatedReadRules.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { ReadProblem } from "./readProblem.ts";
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

// Bound Git silence from the last answer, across failed or hung opens.
export const revisionStreamSilenceMs = checkIntervalMs + readWaitLimitMs;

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
  onSessionsNotice,
  onChanged,
  onUnchanged,
  onBranchesMoved,
  onFailed,
}: RevisionDeliveryAnswers): void {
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

  const noteSessions = useEffectEvent(
    (
      observedSource: PublishedSource,
      revision: string,
      signal: AbortSignal,
    ) => {
      if (
        observedSource === source &&
        visible &&
        delivery === "stream" &&
        !signal.aborted
      )
        onSessionsNotice?.({ revision, signal, receivedAt: Date.now() });
    },
  );

  useEffect(() => {
    if (delivery !== "stream" || !ready || source === undefined || !visible) {
      return;
    }
    const reading = readingRefOf(source);
    let closed = false;
    let subscription:
      | { stream: RevisionStreamSubscription; sessions: AbortController }
      | undefined;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    let reopenTimer: ReturnType<typeof setTimeout> | undefined;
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

    const stopHolding = () => {
      if (subscription !== undefined) {
        const closing = subscription;
        subscription = undefined;
        closing.sessions.abort();
        closing.stream.close();
      }
    };

    const lostStreamProblem = () =>
      new ReadProblem(
        `The revision stream for ${reading} closed or fell silent, so freshness was lost.`,
      );

    // Opens leave the deadline alone; only an answer or expiration re-arms it.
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
      const sessions = new AbortController();
      const next = subscribeRevision(source, revision, {
        onSessionsRevision: (revision) => {
          noteSessions(source, revision, sessions.signal);
        },
        onSample: (sample) => {
          if (closed || subscription?.stream !== next) {
            return;
          }
          onReceived();
          answered = true;
          armSilence();
          actOn(source, sample);
        },
        onFailure: (error: unknown) => {
          if (closed || subscription?.stream !== next) {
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
          if (closed || subscription?.stream !== next) {
            return;
          }
          loseStream(answered);
        },
      });
      subscription = { stream: next, sessions };
    };

    armSilence();
    open();
    return () => {
      closed = true;
      clearReopen();
      clearSilence();
      stopHolding();
    };
  }, [delivery, ready, source, subscribeRevision, visible]);
}
