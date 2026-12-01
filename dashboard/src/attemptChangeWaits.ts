// Following the launch attempts the server runs now (`./launchAttempts.ts`):
// each is waited for (`awaitAttemptChange`), again after each read while it
// still runs. A failed wait retries at its own pace until a newer observation
// supplies a different change count. A change or the end of a bounded wait
// asks for a read of the attempt. Each wait
// names the changes its observation counted, so one told between that read
// and this wait asks for a read too.

import { useEffect, useRef, useState } from "react";
import {
  agentChangedEndpoint,
  changedAnswerSchema,
  type AttemptObservation,
} from "./agentLaunch.ts";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

// A running attempt as last observed: which, and the changes counted then.
type Observed = Pick<AttemptObservation, "id" | "changes">;
type Wait =
  | "active"
  | {
      readonly changes: Observed["changes"];
      readonly timer: ReturnType<typeof setTimeout>;
    };

// Waits for an accepted attempt to change after its observation, which
// answers at once if it already has: whether it changed, or undefined when no
// trustworthy answer came.
export async function awaitAttemptChange(
  { id, changes }: Observed,
  signal: AbortSignal,
): Promise<boolean | undefined> {
  try {
    const response = await fetch(
      `${agentChangedEndpoint}?${new URLSearchParams({
        attempt: id,
        ...(changes === undefined ? {} : { seen: String(changes) }),
      }).toString()}`,
      { signal },
    );
    if (!response.ok) return undefined;
    const answer = changedAnswerSchema.safeParse(await response.json());
    return answer.success ? answer.data.changed : undefined;
  } catch {
    return undefined;
  }
}

// `running` holds the attempts the server runs now, as last observed;
// `reads` counts the reads answered so far; `reread` asks for a prompt read.
export function useAttemptChangeWaits(
  running: readonly Observed[],
  reads: number,
  reread: () => void,
  waitForChange: typeof awaitAttemptChange,
): void {
  // The same text while what is observed stays the same, whatever array
  // holds it.
  const runningKey = JSON.stringify(
    running.map(({ id, changes }): Observed => ({ id, changes })),
  );
  const waiting = useRef(new Map<string, Wait>());
  const [rechecks, setRechecks] = useState(0);
  const unmounted = useRef(new AbortController());
  useEffect(() => {
    const ended = new AbortController();
    const pending = waiting.current;
    unmounted.current = ended;
    return () => {
      ended.abort();
      for (const wait of pending.values()) {
        if (wait !== "active") clearTimeout(wait.timer);
      }
      pending.clear();
    };
  }, []);
  useEffect(() => {
    const ended = unmounted.current.signal;
    for (const observed of JSON.parse(runningKey) as readonly Observed[]) {
      const { id } = observed;
      const wait = waiting.current.get(id);
      if (
        wait === "active" ||
        (wait !== undefined && wait.changes === observed.changes)
      )
        continue;
      if (wait !== undefined) clearTimeout(wait.timer);
      waiting.current.set(id, "active");
      void waitForChange(observed, ended).then((answer) => {
        if (ended.aborted) return;
        if (answer !== undefined) {
          waiting.current.delete(id);
          reread();
          return;
        }
        const timer = setTimeout(() => {
          waiting.current.delete(id);
          setRechecks((count) => count + 1);
        }, checkIntervalMs);
        waiting.current.set(id, { changes: observed.changes, timer });
        // A newer observation may have arrived while the old wait was active.
        setRechecks((count) => count + 1);
      });
    }
  }, [runningKey, reads, reread, waitForChange, rechecks]);
}
