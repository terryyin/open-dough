// One page reads a retained record when its details or follow-up is opened.
// The overview owns listing facts, and a removed listing owns no detail.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useKeyedState } from "./keyedState.ts";
import type { LaunchWithState } from "./launchRecord.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import { withRetainedDetail } from "./sessionListing.ts";
import { sessionKey } from "./sessionReference.ts";

type HeldSession = {
  readonly revision: string;
  readonly record: LaunchWithState;
};

export type ReadRetainedSession = (
  record: Pick<LaunchWithState, "doneAt" | "session"> | undefined,
) => void;

export function useRetainedSessions(
  known: readonly LaunchWithState[],
  revision: string | undefined,
  readSession: MachineReadSource["readRetainedSession"],
) {
  const { values: held, set } = useKeyedState<HeldSession>();
  const reading = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const reads = reading.current;
    return () => {
      for (const controller of reads.values()) controller.abort();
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
    for (const [key, controller] of reading.current) {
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
      if (record?.doneAt === undefined) return;
      const { host, sessionId } = record.session;
      const session = { host, sessionId };
      const key = sessionKey(session);
      if (
        reading.current.has(key) ||
        (revision !== undefined && held.get(key)?.revision === revision)
      )
        return;

      const controller = new AbortController();
      reading.current.set(key, controller);
      void readSession(session, controller.signal).then((answer) => {
        if (controller.signal.aborted) return;
        reading.current.delete(key);
        if (answer?.kind === "found") set(key, answer);
        if (answer?.kind === "missing") set(key, undefined);
      });
    },
    [held, revision, readSession, set],
  );

  const records = useMemo(
    () =>
      held.size === 0
        ? known
        : known.map((record) =>
            withRetainedDetail(
              record,
              held.get(sessionKey(record.session))?.record,
            ),
          ),
    [known, held],
  );
  return { records, readRetainedSession };
}

export const RetainedSessionsOnPage = createContext<ReadRetainedSession>(
  () => undefined,
);

export const useReadRetainedSession = () => useContext(RetainedSessionsOnPage);
