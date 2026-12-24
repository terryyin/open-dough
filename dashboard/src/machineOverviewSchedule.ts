// When the page asks for its machine overview (`./machineOverview.ts`): at
// once when shown, afresh so a listing begun before the page was seen again
// cannot answer it, when asked again, when the projects change, when the live
// notice names another revision, or when a view needs Done history no read
// has asked for; otherwise at the fallback interval.

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { readWaitLimitMs } from "./authenticatedReadRules.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import {
  machineSessionsConfirmationMs,
  type MachineSessionsNotice,
} from "./machineSessionsRevision.ts";
import { usePageVisibility } from "./pageVisibility.ts";
import type { useProjects } from "./projectList.tsx";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";

export const machineSessionsSilenceMs =
  machineSessionsConfirmationMs + readWaitLimitMs;

export function useMachineOverviewSchedule({
  projects,
  machine,
  notice,
  heldRevision,
  lacksHistory,
  read,
}: {
  readonly projects: ReturnType<typeof useProjects>;
  readonly machine: MachineReadSource;
  readonly notice: MachineSessionsNotice | undefined;
  readonly heldRevision: () => string | undefined;
  // Whether a view needs history that is neither held nor last asked for.
  readonly lacksHistory: () => boolean;
  // Reads once, calling `settled` with whether a current answer came. An
  // aborted read settles nothing.
  readonly read: (
    ask: { readonly signal: AbortSignal; readonly fresh: boolean },
    settled: (succeeded: boolean) => void,
  ) => void;
}) {
  const lastProjects = useRef(projects);
  const { visibility, settleRevealed } = usePageVisibility();
  const everRead = useRef(false);
  const lastReadSucceeded = useRef(false);
  const lastAskedNotice = useRef<MachineSessionsNotice | undefined>(undefined);
  const updateSchedule = useRef<(() => void) | undefined>(undefined);
  const [readsSettled, setReadsSettled] = useState(0);
  const [settledFor, setSettledFor] = useState<typeof projects>();
  const [requested, setRequested] = useState(0);
  const lastRequested = useRef(0);
  // Explicit fresh requests, and a page seen again, wait for an observation
  // begun after the ask.
  const freshAsk = useRef<symbol | undefined>(undefined);
  const reread = useCallback(() => {
    setRequested((value) => value + 1);
  }, []);
  const rereadFresh = useCallback(() => {
    freshAsk.current = Symbol();
    reread();
  }, [reread]);
  // Looks again at whether to ask now.
  const reconsider = useCallback(() => {
    updateSchedule.current?.();
  }, []);
  // The page changed what it held, so the live notice may ask again.
  const heldChanged = useCallback(() => {
    lastAskedNotice.current = undefined;
    queueMicrotask(reconsider);
  }, [reconsider]);
  const latestNotice = useEffectEvent(() => notice);
  const readNow = useEffectEvent(read);
  const revisionHeld = useEffectEvent(heldRevision);
  const historyLacking = useEffectEvent(lacksHistory);
  useEffect(() => {
    if (visibility === "hidden") return;
    let current = true;
    const unwanted = new AbortController();
    let reading = false;
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const fallbackAt = Date.now() + checkIntervalMs;
    function liveNotice() {
      const latest = latestNotice();
      if (latest === undefined || latest.signal.aborted) return undefined;
      const expiresAt = latest.receivedAt + machineSessionsSilenceMs;
      return Date.now() < expiresAt ? { latest, expiresAt } : undefined;
    }
    const ask = () => {
      reading = true;
      clearTimeout(waiting);
      lastAskedNotice.current = liveNotice()?.latest;
      const fresh = freshAsk.current;
      readNow(
        {
          signal: unwanted.signal,
          fresh: fresh !== undefined || visibility === "revealed",
        },
        (succeeded) => {
          if (freshAsk.current === fresh) freshAsk.current = undefined;
          lastReadSucceeded.current = succeeded;
          everRead.current = true;
          settleRevealed();
          setReadsSettled((settled) => settled + 1);
          setSettledFor(projects);
        },
      );
    };
    const schedule = () => {
      if (!current || reading) return;
      clearTimeout(waiting);
      if (historyLacking()) {
        ask();
        return;
      }
      const live = liveNotice();
      if (live !== undefined) {
        const { latest, expiresAt } = live;
        if (latest.revision === revisionHeld()) {
          lastAskedNotice.current = latest;
          if (lastReadSucceeded.current) {
            waiting = setTimeout(schedule, expiresAt - Date.now());
            return;
          }
        } else if (
          latest.revision !== lastAskedNotice.current?.revision ||
          latest.signal !== lastAskedNotice.current.signal
        ) {
          ask();
          return;
        }
      }
      waiting = setTimeout(ask, Math.max(0, fallbackAt - Date.now()));
    };
    if (
      visibility === "revealed" ||
      !everRead.current ||
      lastRequested.current !== requested ||
      lastProjects.current !== projects ||
      freshAsk.current !== undefined
    ) {
      lastRequested.current = requested;
      lastProjects.current = projects;
      ask();
    } else schedule();
    updateSchedule.current = schedule;
    return () => {
      current = false;
      updateSchedule.current = undefined;
      clearTimeout(waiting);
      unwanted.abort();
    };
  }, [visibility, readsSettled, settleRevealed, requested, projects, machine]);
  useEffect(() => {
    const signal = notice?.signal;
    signal?.addEventListener("abort", reconsider);
    reconsider();
    return () => {
      signal?.removeEventListener("abort", reconsider);
    };
  }, [notice, reconsider]);
  return {
    readsSettled,
    settledFor,
    reread,
    rereadFresh,
    reconsider,
    heldChanged,
  };
}
