// The single machine overview each visible page reads for session projections.

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import type { Alerts, MachineAnswer, LaunchWithState } from "./agentLaunch.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import type { MachineSessionsNotice } from "./machineSessionsRevision.ts";
import { usePageVisibility } from "./pageVisibility.ts";
import type { useProjects } from "./projectList.tsx";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";
import { sessionKey } from "./sessionReference.ts";
import { replaced } from "./sessionRecords.ts";

type ReadFacts = Omit<MachineAnswer, "records">;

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
  // The revision of the latest full answer this page's reads took.
  const heldRevision = useRef<string | undefined>(undefined);
  const setRecords = useCallback(
    (
      change: (known: readonly LaunchWithState[]) => readonly LaunchWithState[],
    ) => {
      // An action changed what the page shows outside the poll: the held
      // revision no longer matches this view, so the next poll asks in full.
      heldRevision.current = undefined;
      setSessions((current) => ({ ...current, known: change(current.known) }));
    },
    [],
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
  const freshAsk = useRef(false);
  const reread = useCallback(() => {
    setRequested((value) => value + 1);
  }, []);
  const latestNotice = useEffectEvent(() => notice);
  const lastAskedNotice = useRef<MachineSessionsNotice | undefined>(undefined);
  const takeNotice = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    if (visibility === "hidden") return;
    let current = true;
    // A read this effect no longer wants, such as once the page is hidden,
    // stops waiting; other viewers' observation goes on.
    const unwanted = new AbortController();
    let reading = false;
    let waiting: ReturnType<typeof setTimeout> | undefined;
    function pendingNotice() {
      const latest = latestNotice();
      const previous = lastAskedNotice.current;
      if (latest === undefined || latest.signal.aborted) return false;
      if (latest.revision === heldRevision.current) {
        lastAskedNotice.current = latest;
        return false;
      }
      return (
        latest.revision !== previous?.revision ||
        latest.signal !== previous.signal
      );
    }
    const read = () => {
      reading = true;
      clearTimeout(waiting);
      const latest = latestNotice();
      if (latest !== undefined && !latest.signal.aborted)
        lastAskedNotice.current = latest;

      const askedAt = Date.now();
      asks.current += 1;
      const ask = asks.current;
      const fresh = freshAsk.current;
      freshAsk.current = false;
      void machine
        .readSessionsSince(
          heldRevision.current,
          unwanted.signal,
          fresh ? { fresh: true } : undefined,
        )
        .then((answered) => {
          if (!current) return;
          if (answered !== undefined && "unchanged" in answered) {
            // What the page holds still stands: only this ask answered it.
            setSessions((current) => ({ ...current, answeredAsk: ask }));
          } else if (answered !== undefined) {
            const { records, revision, ...facts } = answered;
            heldRevision.current = revision;
            const kept = records.filter(
              (record) =>
                (deletedAt.current.get(sessionKey(record.session)) ?? -1) <
                askedAt,
            );
            setSessions((current) => ({
              known: replaced(kept, current.known, current.read ? askedAt : 0),
              read: true,
              answeredAsk: ask,
              ...facts,
            }));
          }
          setOffersReading(false);
          everRead.current = true;
          settleRevealed();
          setReadsSettled((settled) => settled + 1);
          setSettledFor(projects);
        });
    };
    if (
      visibility === "revealed" ||
      !everRead.current ||
      lastRequested.current !== requested ||
      lastProjects.current !== projects ||
      pendingNotice()
    ) {
      lastRequested.current = requested;
      lastProjects.current = projects;
      read();
    } else waiting = setTimeout(read, checkIntervalMs);
    takeNotice.current = () => {
      if (!reading && pendingNotice()) read();
    };
    return () => {
      current = false;
      takeNotice.current = undefined;
      clearTimeout(waiting);
      unwanted.abort();
    };
  }, [visibility, readsSettled, settleRevealed, requested, projects, machine]);
  useEffect(() => {
    takeNotice.current?.();
  }, [notice]);

  const setFacts = useCallback((facts: ReadFacts) => {
    // Same as setRecords: facts from an action are not the poll's revision.
    heldRevision.current = undefined;
    setSessions((current) => ({ ...current, ...facts }));
  }, []);
  return {
    sessions,
    settledFor,
    offersReading,
    readsSettled,
    asks,
    reread,
    rereadOffers: () => {
      setOffersReading(true);
      freshAsk.current = true;
      reread();
    },
    setFacts,
    setRecords,
    deletedAt,
  };
}
