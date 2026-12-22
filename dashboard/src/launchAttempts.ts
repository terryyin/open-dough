// The launches the developer asked for from this page, and the startup of
// each story and project as the machine's launch attempts show it
// (`./agentLaunches.ts`). Asking sends the action's request
// (`./launchStarts.ts`) to the local launch owner, which answers once it accepted the exact request; the page then follows
// that accepted attempt through the machine's sessions until its outcome
// settles (`./askedLaunches.ts`, `./attemptChangeWaits.ts`). Each story's
// startup, from whichever page, is told from the same attempts
// (`./storyStartup.ts`) and, once settled, from the published snapshot shown
// (`./startupReconciliation.ts`). A lost answer keeps its story protected
// until a read asked afterwards shows whether it was accepted; startups in
// need of reconciliation are rechecked and continued outside their frames
// (`./startupRecoveries.ts`).

import type { HostOperations } from "./sessionCapabilities.ts";
import type {
  AttemptObservation,
  LaunchChoices,
  LaunchWithState,
  LaunchWorkflow,
  KeptStart,
} from "./agentLaunch.ts";
import { useAskedLaunches } from "./askedLaunches.ts";
import {
  useAttemptChangeWaits,
  type awaitAttemptChange,
} from "./attemptChangeWaits.ts";
import type { requestAgentAcceptance } from "./agentLaunchClient.ts";
import type { StartAnswer } from "./useLaunchConfirmation.tsx";
import type { FollowUpSource } from "./followUpRequest.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import {
  adHocKey,
  askedRequests,
  attemptKey,
  reorderConflictKey,
  shownAttempt,
  type LaunchAttempt,
  type OnLaunched,
} from "./pageAttempt.ts";
import { usePublishedConflictRead } from "./publishedConflictRead.ts";
import {
  handOverOf,
  type ReorderConflictHandOver,
} from "./reorderConflictLaunches.ts";
import type { ReorderConflict } from "./reorderConflictRequest.ts";
import { useLaunchStarts, type LaunchWorkItem } from "./launchStarts.ts";
import type { PageSessionHistory } from "./sessionHistoryNeeds.ts";
import {
  storiesAsked,
  storyStartup,
  type StoryStartup,
} from "./storyStartup.ts";
import {
  useStartupReconciliation,
  type PublishedShown,
} from "./startupReconciliation.ts";
import {
  useStartupRecovery,
  type AttemptEvidence,
  type StartupRecoveries,
} from "./startupRecoveries.ts";

export type { LaunchAttempt, OnLaunched } from "./pageAttempt.ts";

export type LaunchAttemptSource = {
  readonly accept: typeof requestAgentAcceptance;
  readonly waitForChange: typeof awaitAttemptChange;
};

export type LaunchAttempts = StartupRecoveries & {
  attemptOf(
    sourceId: string,
    identity: string,
    workflow: LaunchWorkflow,
  ): LaunchAttempt | undefined;
  // The story's startup, from whichever page it was asked.
  storyStartupOf(sourceId: string, identity: string): StoryStartup | undefined;
  // The startups of the project's stories, from whichever page asked them.
  storyStartupsOf(sourceId: string): readonly StoryStartup[];
  // Asks the local service to start the workflow on the project's work item
  // in the chosen host, with the developer's optional instruction, and
  // answers whether it was accepted, or the execution checkout's existing
  // changes the developer has yet to confirm, with nothing started.
  start(
    sourceId: string,
    work: LaunchWorkItem,
    workflow: LaunchWorkflow,
    choices: LaunchChoices,
    onLaunched: OnLaunched,
  ): Promise<StartAnswer>;
  // Asks for an ad hoc session in the project, with the developer's optional
  // first message, following up `followUp` when given, and answers as
  // `start` does. `presentTerminal` is called with the started session only
  // when the request carried no instruction.
  startAdHoc: (
    sourceId: string,
    choices: LaunchChoices,
    presentTerminal: OnLaunched,
    followUp?: FollowUpSource,
  ) => Promise<StartAnswer>;
  // The project's ad hoc launch from this page in flight, or its last failed
  // or uncertain answer; a follow-up's is its source's own.
  adHocAttemptOf: (
    sourceId: string,
    followUp?: FollowUpSource,
  ) => LaunchAttempt | undefined;
  // Hands a backlog reorder conflict to a session with the choices Start
  // session offers unedited, and answers as `start` does.
  startReorderConflict: (
    sourceId: string,
    conflict: ReorderConflict,
  ) => Promise<StartAnswer>;
  // What became of the conflict's hand-over from this page.
  reorderConflictHandOverOf: (
    sourceId: string,
    conflict: ReorderConflict,
  ) => ReorderConflictHandOver | undefined;
};

// Keeps each launch this page asked for under its key and follows accepted
// ones through the machine's attempts (`observed`) and sessions (`records`);
// `reread` asks for a prompt read of them, which every attempt the server
// runs gets once it changes. `reads` counts the reads answered so far.
export function useLaunchAttempts({
  source,
  observed,
  readRetainedAttempt,
  keptStarts,
  hostOperations,
  attemptEvidence,
  answeredAsk,
  asksSoFar,
  records,
  history,
  reads,
  reread,
  published,
}: {
  readonly source: LaunchAttemptSource;
  readonly observed: readonly AttemptObservation[];
  readonly readRetainedAttempt: MachineReadSource["readRetainedAttempt"];
  readonly keptStarts: readonly KeptStart[];
  readonly hostOperations: HostOperations;
  readonly attemptEvidence: AttemptEvidence;
  // Which read of the machine's sessions, counted as asked, answered
  // latest, and how many were asked so far.
  readonly answeredAsk: number;
  readonly asksSoFar: () => number;
  readonly records: readonly LaunchWithState[];
  readonly history: Pick<PageSessionHistory, "state">;
  readonly reads: number;
  readonly reread: () => void;
  readonly published: PublishedShown;
}): LaunchAttempts {
  const {
    pages: attempts,
    latest,
    launch,
  } = useAskedLaunches({
    accept: source.accept,
    observed,
    readRetainedAttempt,
    records,
    history,
    answeredAsk,
    asksSoFar,
    reread,
  });

  const { start, startAdHoc, startReorderConflict } = useLaunchStarts(launch);

  // Every attempt the machine's sessions carry as still needing attention,
  // and those this page had accepted that they do not carry, as last observed.
  const known: readonly AttemptObservation[] = [
    ...observed,
    ...[...attempts.values()].flatMap((page) =>
      page.kind === "accepted" &&
      !observed.some((read) => read.id === page.attempt.id)
        ? [latest(page.attempt, page.acceptedAfter)]
        : [],
    ),
  ];

  const reconciled = useStartupReconciliation({
    known,
    ...published,
  });

  usePublishedConflictRead(attempts, latest, published);

  useAttemptChangeWaits(
    known.filter((attempt) => attempt.running && attempt.outcome === undefined),
    reads,
    reread,
    source.waitForChange,
  );

  const asked = askedRequests([...attempts.values()]);
  const storyStartupOf = (sourceId: string, identity: string) =>
    storyStartup(asked, known, sourceId, identity, reconciled, keptStarts);
  const recoveries = useStartupRecovery({
    known,
    hostOperations,
    unacknowledged: asked.unacknowledged,
    attemptEvidence,
    answeredAsk,
    asksSoFar,
    shown: published.shown,
    storyStartupOf,
    reread,
    readAfresh: published.readAfresh,
  });

  return {
    storyStartupsOf: (sourceId) =>
      storiesAsked(
        [
          ...known.map(({ request }) => request),
          ...asked.submitting,
          ...asked.unacknowledged.map(({ request }) => request),
        ],
        sourceId,
      ).flatMap((identity) => storyStartupOf(sourceId, identity) ?? []),
    attemptOf: (sourceId, identity, workflow) =>
      shownAttempt(
        attempts.get(attemptKey(sourceId, identity, workflow)),
        latest,
      ),
    storyStartupOf,
    start,
    startAdHoc,
    adHocAttemptOf: (sourceId, followUp) =>
      shownAttempt(attempts.get(adHocKey(sourceId, followUp)), latest),
    startReorderConflict,
    reorderConflictHandOverOf: (sourceId, conflict) =>
      handOverOf(attempts.get(reorderConflictKey(sourceId, conflict)), latest),
    ...recoveries,
  };
}
