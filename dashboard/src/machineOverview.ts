// The single machine overview each visible page reads for session projections.
// `./machineOverviewSchedule.ts` decides when it is read.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Alerts, MachineAnswer, LaunchWithState } from "./agentLaunch.ts";
import { useMachineOverviewSchedule } from "./machineOverviewSchedule.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import type { MachineSessionsNotice } from "./machineSessionsRevision.ts";
import type { useProjects } from "./projectList.tsx";
import {
  holdsHistory,
  nextOverviewAsk,
  sessionHistoryNeeds,
  storyHistoryIn,
  type AskedHistory,
  type HeldOverview,
  type PageSessionHistory,
} from "./sessionHistoryNeeds.ts";
import { sessionKey } from "./sessionReference.ts";
import { replaced } from "./sessionRecords.ts";

type ReadFacts = Omit<MachineAnswer, "records">;

export function useMachineOverview(
  projects: ReturnType<typeof useProjects>,
  machine: MachineReadSource,
  notice: MachineSessionsNotice | undefined,
) {
  const [sessions, setSessions] = useState<
    {
      readonly known: readonly LaunchWithState[];
      readonly read: boolean;
      // The history the answer on hold was asked with.
      readonly history: AskedHistory | undefined;
      // Which read, counted as asked, answered latest.
      readonly answeredAsk: number;
      readonly alerts?: Alerts;
    } & Omit<ReadFacts, "alerts">
  >({
    known: [],
    doneCounts: {},
    answeredAsk: 0,
    attempts: [],
    attemptsReadable: true,
    hostOperations: {},
    creations: [],
    read: false,
    history: undefined,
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
  // The latest full answer this page's reads took, until an action changes
  // what it says.
  const held = useRef<HeldOverview | undefined>(undefined);
  // Kept apart from `held`, so that a failed read is not asked again at once.
  const lastAskedHistory = useRef<AskedHistory | undefined>(undefined);
  const actionVersion = useRef(0);
  const recordsChangedAt = useRef(new Map<string, number>());
  const factsChangedAt = useRef(0);
  const asks = useRef(0);
  const [offersReading, setOffersReading] = useState(false);
  const [needs] = useState(sessionHistoryNeeds);
  const neededHistory = () =>
    machine.namesHistory === true ? needs.collected() : "whole";
  const {
    readsSettled,
    settledFor,
    reread,
    rereadFresh,
    reconsider,
    heldChanged,
  } = useMachineOverviewSchedule({
    projects,
    machine,
    notice,
    heldRevision: () => held.current?.revision,
    lacksHistory: () => {
      const needed = neededHistory();
      return (
        !holdsHistory(held.current?.history, needed) &&
        !holdsHistory(lastAskedHistory.current, needed)
      );
    },
    read: ({ signal, fresh }, settled) => {
      const askedAt = Date.now();
      const action = actionVersion.current;
      asks.current += 1;
      const ask = asks.current;
      const { revision: base, history } = nextOverviewAsk(
        held.current,
        neededHistory(),
      );
      lastAskedHistory.current = history;
      const options = {
        ...(fresh ? { fresh } : {}),
        ...(history === "whole" ? {} : { history }),
      };
      void machine
        .readSessionsSince(
          base,
          signal,
          Object.keys(options).length === 0 ? undefined : options,
        )
        .then((answered) => {
          if (signal.aborted) return;
          const superseded = action !== actionVersion.current;
          if (answered !== undefined && "unchanged" in answered) {
            // What the page holds still stands: only this ask answered it.
            setSessions((current) => ({ ...current, answeredAsk: ask }));
          } else if (answered !== undefined) {
            const { records, revision, ...facts } = answered;
            if (!superseded) held.current = { revision, history };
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
              history,
              answeredAsk: ask,
            }));
          }
          setOffersReading(false);
          settled(answered !== undefined && !superseded);
        });
    },
  });
  useEffect(() => needs.listen(reconsider), [needs, reconsider]);
  const invalidateRevision = useCallback(() => {
    actionVersion.current += 1;
    held.current = undefined;
    heldChanged();
    return actionVersion.current;
  }, [heldChanged]);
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
  const setFacts = useCallback(
    (facts: ReadFacts) => {
      factsChangedAt.current = invalidateRevision();
      setSessions((current) => ({ ...current, ...facts }));
    },
    [invalidateRevision],
  );
  const { history: answeredHistory } = sessions;
  const history = useMemo<PageSessionHistory>(
    () => ({
      state: needs.state,
      ofStory: (sourceId, identity) =>
        storyHistoryIn(answeredHistory, sourceId, identity),
    }),
    [needs, answeredHistory],
  );
  return {
    sessions,
    history,
    settledFor,
    offersReading,
    readsSettled,
    asks,
    reread,
    rereadFresh,
    rereadOffers: () => {
      setOffersReading(true);
      rereadFresh();
    },
    setFacts,
    setRecords,
    deletedAt,
  };
}
