import { useEffect, useRef } from "react";
import { useKeyedState } from "./keyedState.ts";
import type { AttemptObservation } from "./launchOutcome.ts";
import type { readRetainedAttempt } from "./machineSessionsReads.ts";
import type { PageAttempt } from "./pageAttempt.ts";

type AttemptRead = {
  readonly afterAsk: number;
  readonly controller: AbortController;
  pending: boolean;
};

// Read only a page-owned accepted attempt a subsequent overview omits.
// Missing and unreadable results can retry after another answered overview.
export function useFollowedAttempts(
  pages: ReadonlyMap<string, PageAttempt>,
  observed: readonly AttemptObservation[],
  answeredAsk: number,
  readRetained: typeof readRetainedAttempt,
) {
  const { values, set } = useKeyedState<AttemptObservation>();
  const reads = useRef(new Map<string, AttemptRead>());

  useEffect(() => {
    const active = reads.current;
    return () => {
      for (const read of active.values()) read.controller.abort();
      active.clear();
    };
  }, []);

  useEffect(() => {
    const wanted = new Set<string>();
    for (const page of pages.values()) {
      if (
        page.kind === "accepted" &&
        page.acceptedAfter < answeredAsk &&
        page.attempt.outcome === undefined &&
        !observed.some(({ id }) => id === page.attempt.id)
      )
        wanted.add(page.attempt.id);
    }

    // Once the overview names an attempt again, it owns the newest evidence.
    // A pending retained answer cannot be used even if a later overview omits it.
    for (const [id, read] of reads.current) {
      if (wanted.has(id)) continue;
      read.controller.abort();
      reads.current.delete(id);
      if (values.has(id)) set(id, undefined);
    }

    for (const id of wanted) {
      const previous = reads.current.get(id);
      if (
        previous?.pending ||
        previous?.afterAsk === answeredAsk ||
        values.get(id)?.outcome !== undefined
      )
        continue;
      const controller = new AbortController();
      const read = { afterAsk: answeredAsk, controller, pending: true };
      reads.current.set(id, read);
      void readRetained(id, controller.signal).then((answer) => {
        read.pending = false;
        if (!controller.signal.aborted && answer?.kind === "found")
          set(id, answer.attempt);
      });
    }
  }, [pages, observed, answeredAsk, readRetained, set, values]);

  return values;
}
