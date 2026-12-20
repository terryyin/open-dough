import { useProjects } from "./projectList.tsx";
// Machine sessions and this page's launch attempts have one browser owner.

import { useLaunchAttempts, type LaunchAttempts } from "./launchAttempts.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import { useMachineOverview } from "./machineOverview.ts";
import type { MachineSessionsNotice } from "./machineSessionsRevision.ts";
import type { PublishedShown } from "./startupReconciliation.ts";
import {
  useLaunchRecordActions,
  type LaunchRecordActions,
} from "./launchRecordActions.ts";
import { launchOffers, type LaunchOffers } from "./launchOffers.ts";
import { newestDoneSessions } from "./newestDoneSessions.ts";
import type { ReadSessions } from "./readSessions.ts";
import { newestIn } from "./sessionHistoryNeeds.ts";
import { useRetainedSessions } from "./retainedHistory.ts";
import { storyStarts } from "./storyStarts.ts";

export type MachineSessions = ReadSessions &
  LaunchOffers &
  LaunchAttempts &
  LaunchRecordActions;

// `published` is what the page shows of published work, which settled
// launches reconcile with. `machine` is the page-supplied sessions and
// acceptance reads.
export function useAgentLaunches(
  published: PublishedShown,
  machine: MachineReadSource,
  notice: MachineSessionsNotice | undefined,
): MachineSessions {
  const projects = useProjects();
  const {
    sessions,
    history,
    neededHistory,
    settledFor,
    offersReading,
    readsSettled,
    asks,
    reread,
    rereadFresh,
    rereadOffers,
    setFacts,
    setRecords,
    deletedAt,
  } = useMachineOverview(projects, machine, notice);
  const {
    known,
    creations,
    read: readAnswered,
    alerts,
    keptStarts,
    starts,
    attempts: observed,
    attemptsReadable,
    answeredAsk,
  } = sessions;
  const retained = useRetainedSessions(known, machine.readRetainedSession);
  const attempts = useLaunchAttempts({
    source: {
      accept: machine.requestAcceptance,
      waitForChange: machine.waitForAttemptChange,
    },
    observed,
    readRetainedAttempt: machine.readRetainedAttempt,
    keptStarts,
    hostOperations: sessions.hostOperations,
    attemptEvidence: !readAnswered
      ? readsSettled === 0
        ? "unread"
        : "unanswered"
      : attemptsReadable
        ? "read"
        : "unreadable",
    answeredAsk,
    asksSoFar: () => asks.current,
    records: known,
    history,
    reads: readsSettled,
    reread,
    published,
  });

  const recordActions = useLaunchRecordActions({
    requests: machine,
    neededHistory,
    setRecords,
    setFacts,
    deletedAt,
  });

  const configured = (sourceId: string) =>
    projects.some((project) => project.id === sourceId);
  const configuredKnown = retained.records.filter((record) =>
    configured(record.request.source),
  );
  return {
    rereadOffers,
    rereadSessions: rereadFresh,
    records: readAnswered ? configuredKnown : undefined,
    readRetainedSession: retained.readRetainedSession,
    history,
    doneCounts: sessions.doneCounts,
    newestDone: readAnswered
      ? newestDoneSessions({
          records: retained.records,
          latest: newestIn(sessions.history),
          doneCounts: sessions.doneCounts,
          configured,
        })
      : undefined,
    workspaces: sessions.workspaces,
    sessionsSettled: settledFor === projects,
    creations,
    hostOperations: sessions.hostOperations,
    alerts,
    feedbackMaintenance: sessions.feedbackMaintenance,
    ...launchOffers(sessions, readAnswered && !offersReading),
    ...storyStarts(keptStarts, starts),
    launched: configuredKnown,
    ...attempts,
    ...recordActions,
  };
}
