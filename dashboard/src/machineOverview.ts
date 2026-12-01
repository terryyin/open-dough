// The single machine overview each visible page reads for session projections.

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import type { Alerts, MachineAnswer, LaunchWithState } from "./agentLaunch.ts";
import { readWaitLimitMs } from "./authenticatedReadRules.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import {
  machineSessionsConfirmationMs,
  type MachineSessionsNotice,
} from "./machineSessionsRevision.ts";
import { usePageVisibility } from "./pageVisibility.ts";
import type { useProjects } from "./projectList.tsx";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";
import { sessionKey } from "./sessionReference.ts";
import { replaced } from "./sessionRecords.ts";

type ReadFacts = Omit<MachineAnswer, "records">;
export const machineSessionsSilenceMs =
  machineSessionsConfirmationMs + readWaitLimitMs;

export function useMachineOverview(
  projects: ReturnType<typeof useProjects>,
  machine: MachineReadSource,
  notice: MachineSessionsNotice | undefined,
) {
  const lastProjects = useRef(projects);
  const [sessions, setSessions] = useState<
    {
      readonly known: readonly LaunchWithState[];
      readonly read: boolean;
      // Which read, counted as asked, answered latest.
      readonly answeredAsk: number;
      readonly alerts?: Alerts;
      // The history revision the latest full answer names.
      readonly historyRevision?: string | undefined;
    } & Omit<ReadFacts, "alerts">
  >({
    known: [],
    answeredAsk: 0,
    attempts: [],
    attemptsReadable: true,
    hostOperations: {},
    creations: [],
    read: false,
    establishing: [],
    establishingPreparation: [],
    establishingHosts: [],
    keptStarts: [],
    starts: [],
    definitions: [],
    sessionPolicies: [],
    workspaces: [],
  });
  // Reads predating deletion must not restore the deleted record.
  const deletedAt = useRef(new Map<string, number>());
  const { visibility, settleRevealed } = usePageVisibility();
  const everRead = useRef(false);
  const lastReadSucceeded = useRef(false);
  // The revision of the latest full answer this page's reads took.
  const heldRevision = useRef<string | undefined>(undefined);
  const actionVersion = useRef(0);
  const recordsChangedAt = useRef(new Map<string, number>());
  const factsChangedAt = useRef(0);
  const lastAskedNotice = useRef<MachineSessionsNotice | undefined>(undefined);
  const updateSchedule = useRef<(() => void) | undefined>(undefined);
  const invalidateRevision = useCallback(() => {
    actionVersion.current += 1;
    heldRevision.current = undefined;
    lastAskedNotice.current = undefined;
    queueMicrotask(() => {
      updateSchedule.current?.();
    });
    return actionVersion.current;
  }, []);
  const setRecords = useCallback(
    (
      keys: readonly string[],
      change: (known: readonly LaunchWithState[]) => readonly LaunchWithState[],
    ) => {
      const changedAt = invalidateRevision();
      for (const key of keys) recordsChangedAt.current.set(key, changedAt);
      setSessions((current) => ({ ...current, known: change(current.known) }));
    },
    [invalidateRevision],
  );
  const asks = useRef(0);
  const [readsSettled, setReadsSettled] = useState(0);
  // The project list under which the latest ended read was asked.
  const [settledFor, setSettledFor] = useState<typeof projects>();
  const [offersReading, setOffersReading] = useState(false);
  const [requested, setRequested] = useState(0);
  const lastRequested = useRef(0);
  // The next asked read must observe evidence begun after it; only
  // `rereadOffers` (Host switch) sets this. Regular polls stay unmarked.
  const freshAsk = useRef<symbol | undefined>(undefined);
  const reread = useCallback(() => {
    setRequested((value) => value + 1);
  }, []);
  const latestNotice = useEffectEvent(() => notice);
  useEffect(() => {
    if (visibility === "hidden") return;
    let current = true;
    // A read this effect no longer wants, such as once the page is hidden,
    // stops waiting; other viewers' observation goes on.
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
    const read = () => {
      reading = true;
      clearTimeout(waiting);
      lastAskedNotice.current = liveNotice()?.latest;

      const askedAt = Date.now();
      const action = actionVersion.current;
      asks.current += 1;
      const ask = asks.current;
      const fresh = freshAsk.current;
      void machine
        .readSessionsSince(
          heldRevision.current,
          unwanted.signal,
          fresh === undefined ? undefined : { fresh: true },
        )
        .then((answered) => {
          if (!current) return;
          if (freshAsk.current === fresh) freshAsk.current = undefined;
          const superseded = action !== actionVersion.current;
          lastReadSucceeded.current = answered !== undefined && !superseded;
          if (answered !== undefined && "unchanged" in answered) {
            // What the page holds still stands: only this ask answered it.
            setSessions((current) => ({ ...current, answeredAsk: ask }));
          } else if (answered !== undefined) {
            const { records, revision, ...facts } = answered;
            if (!superseded) heldRevision.current = revision;
            const kept = records.filter(
              (record) =>
                (deletedAt.current.get(sessionKey(record.session)) ?? -1) <
                askedAt,
            );
            setSessions((current) => ({
              ...(factsChangedAt.current > action ? current : facts),
              known: replaced(
                kept,
                current.known,
                current.read ? askedAt : 0,
                (record) =>
                  (recordsChangedAt.current.get(sessionKey(record.session)) ??
                    0) > action,
              ),
              read: true,
              answeredAsk: ask,
            }));
          }
          setOffersReading(false);
          everRead.current = true;
          settleRevealed();
          setReadsSettled((settled) => settled + 1);
          setSettledFor(projects);
        });
    };
    const schedule = () => {
      if (!current || reading) return;
      clearTimeout(waiting);
      const live = liveNotice();
      if (live !== undefined) {
        const { latest, expiresAt } = live;
        if (latest.revision === heldRevision.current) {
          lastAskedNotice.current = latest;
          if (lastReadSucceeded.current) {
            waiting = setTimeout(schedule, expiresAt - Date.now());
            return;
          }
        } else if (
          latest.revision !== lastAskedNotice.current?.revision ||
          latest.signal !== lastAskedNotice.current.signal
        ) {
          read();
          return;
        }
      }
      waiting = setTimeout(read, Math.max(0, fallbackAt - Date.now()));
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
      read();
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
    const update = () => {
      updateSchedule.current?.();
    };
    signal?.addEventListener("abort", update);
    update();
    return () => {
      signal?.removeEventListener("abort", update);
    };
  }, [notice]);

  const setFacts = useCallback(
    (facts: ReadFacts) => {
      factsChangedAt.current = invalidateRevision();
      setSessions((current) => ({ ...current, ...facts }));
    },
    [invalidateRevision],
  );
  return {
    sessions,
    settledFor,
    offersReading,
    readsSettled,
    asks,
    reread,
    rereadOffers: () => {
      setOffersReading(true);
      freshAsk.current = Symbol();
      reread();
    },
    setFacts,
    setRecords,
    deletedAt,
  };
}
