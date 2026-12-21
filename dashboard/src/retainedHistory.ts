// One page reads a retained record when its details or follow-up is opened.
// The overview owns listing facts, and a removed listing owns no detail.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { useKeyedState } from "./keyedState.ts";
import type { LaunchWithState } from "./launchRecord.ts";
import type { RetainedSessionRead } from "./machineSessionsRevision.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import { withRetainedDetail } from "./sessionListing.ts";
import { sessionKey } from "./sessionReference.ts";

// Report text is reused by receipt in withRetainedDetail. A follow-up
// also needs detail such as landing evidence, which can change independently
// of the report. Share pending reads and refresh on each new disclosure.
type RetainedListing = Pick<
  LaunchWithState,
  "doneAt" | "session" | "completionListing"
>;
type PendingRead = {
  readonly controller: AbortController;
  readonly receipt: string | undefined;
  readonly result: Promise<boolean>;
};

export type ReadRetainedSession = (
  record: RetainedListing,
) => Promise<boolean> | undefined;

export function useRetainedSessions(
  known: readonly LaunchWithState[],
  readSession: MachineReadSource["readRetainedSession"],
) {
  const { values: held, set } =
    useKeyedState<Extract<RetainedSessionRead, { kind: "found" }>["record"]>();
  const reading = useRef(new Map<string, PendingRead>());

  useEffect(() => {
    const reads = reading.current;
    return () => {
      for (const { controller } of reads.values()) controller.abort();
      reads.clear();
    };
  }, []);

  useEffect(() => {
    if (reading.current.size === 0 && held.size === 0) return;
    const retained = new Set(
      known
        .filter(({ doneAt }) => doneAt !== undefined)
        .map(({ session }) => sessionKey(session)),
    );
    for (const [key, { controller }] of reading.current) {
      if (retained.has(key)) continue;
      controller.abort();
      reading.current.delete(key);
    }
    for (const key of held.keys()) {
      if (!retained.has(key)) set(key, undefined);
    }
  }, [known, held, set]);

  const readRetainedSession = useCallback<ReadRetainedSession>(
    (record) => {
      if (record.doneAt === undefined) return;
      const { host, sessionId } = record.session;
      const session = { host, sessionId };
      const key = sessionKey(session);
      const receipt = record.completionListing?.receipt;
      const pending = reading.current.get(key);
      if (pending !== undefined) {
        if (pending.receipt === receipt) return pending.result;
        pending.controller.abort();
        reading.current.delete(key);
      }
      const controller = new AbortController();
      const result = readSession(session, controller.signal).then((answer) => {
        if (controller.signal.aborted) return false;
        reading.current.delete(key);
        if (answer?.kind === "missing") set(key, undefined);
        if (answer?.kind !== "found") return false;
        if (
          receipt !== undefined &&
          answer.record.completion?.receipt !== receipt
        )
          return false;
        set(key, answer.record);
        return true;
      });
      reading.current.set(key, { controller, receipt, result });
      return result;
    },
    [readSession, set],
  );

  const records = useMemo(
    () =>
      held.size === 0
        ? known
        : known.map((record) =>
            withRetainedDetail(record, held.get(sessionKey(record.session))),
          ),
    [known, held],
  );
  return { records, readRetainedSession };
}

export const RetainedSessionsOnPage = createContext<ReadRetainedSession>(
  () => undefined,
);

// An open view follows its report receipt. Unrelated overview changes
// never retry a failed read or request another copy of the same report.
export function useInspectRetainedSession(record: RetainedListing) {
  const read = useContext(RetainedSessionsOnPage);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const inspect = useEffectEvent(() => read(record));
  const key = sessionKey(record.session);
  const receipt = record.completionListing?.receipt;
  useEffect(() => {
    let current = true;
    setFailed(false);
    void inspect()?.then((found) => {
      if (current && !found) setFailed(true);
    });
    return () => {
      current = false;
    };
  }, [key, receipt, attempt]);
  if (!failed) return undefined;
  return () => {
    setAttempt((previous) => previous + 1);
  };
}
