// Project Intent's CI time without runner waits history as its CI evidence
// owner reads it (`./IntentCiEvidence.tsx`), through
// `./authenticatedIntentCiHistoryRead.ts`: read with each read of the trunk's
// judgment (`./useIntentCiJudgment.ts` names each one's round) -- when Intent
// shows Project Intent, when the trunk is observed at a new revision, and on
// Check again -- and never on time alone, or while there is no round. A later
// read keeps the history shown until it answers; one that fails is said
// beside it.

import { useEffect, useState } from "react";
import { unreadMeasureHistoryReason } from "./ciHistoryMeasureCapability.ts";
import { intentCiHistorySourceKey } from "./intentCiHistorySourceKey.ts";
import { useIntentCiReads } from "./pageReads.tsx";
import type { ProjectCiHistory } from "./projectCiHistory.ts";
import type { PublishedSource } from "./publishedSource.ts";

// The history shown, if any has been read for the source, and why the
// latest read failed, if it did.
export type HistoryReading = {
  readonly source: PublishedSource;
  readonly shown: ProjectCiHistory | undefined;
  readonly failed: string | undefined;
};

export function useIntentCiHistory(
  source: PublishedSource,
  round: string | undefined,
): HistoryReading | undefined {
  const { readHistory } = useIntentCiReads();
  const [shown, setShown] = useState<ProjectCiHistory | undefined>(undefined);
  const [failed, setFailed] = useState<string | undefined>(undefined);
  // Another source's history is never shown as this one's.
  const sourceKey = intentCiHistorySourceKey(source);
  const [readFor, setReadFor] = useState(sourceKey);
  if (readFor !== sourceKey) {
    setReadFor(sourceKey);
    setShown(undefined);
    setFailed(undefined);
  }

  useEffect(() => {
    if (round === undefined) return;
    const controller = new AbortController();
    void readHistory(source, controller.signal).then(
      (history) => {
        if (controller.signal.aborted) return;
        setShown(history);
        setFailed(undefined);
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setFailed(
          error instanceof Error && error.message !== ""
            ? error.message
            : unreadMeasureHistoryReason,
        );
      },
    );
    return () => {
      controller.abort();
    };
  }, [source, round, readHistory]);

  if (round === undefined) return undefined;
  return readFor === sourceKey
    ? { source, shown, failed }
    : { source, shown: undefined, failed: undefined };
}
