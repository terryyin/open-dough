// Startups needing the developer outside the story frame (`./StartupRecovery.tsx`):
// recheck, Continue, No session started for a cloud start, and Update worktree
// and retry for incomplete installs.

import type { HostOperations } from "./sessionCapabilities.ts";
import { useCallback, useEffect } from "react";
import {
  laterAttempt,
  launchVerifiable,
  needsReconciliation,
  worktreeUpdateNeeded,
  type AgentLaunchRequest,
  type AttemptObservation,
} from "./agentLaunch.ts";
import type { LaunchProblem } from "./agentLaunchClient.ts";
import { useKeyedState } from "./keyedState.ts";
import type { Unacknowledged } from "./pageAttempt.ts";
import {
  continueProblem,
  noSessionProblem,
  recheckProblem,
  updateWorktreeProblem,
} from "./recoveryProblems.ts";
import type { ShownSnapshot } from "./startupReconciliation.ts";
import {
  attemptCause,
  storiesAsked,
  type ReconciliationCause,
  type StoryStartup,
} from "./storyStartup.ts";

export type StartupRecoveryItem = {
  readonly key: string;
  readonly request: AgentLaunchRequest;
  readonly cause: ReconciliationCause | "waiting";
  readonly attempt?: AttemptObservation;
  readonly problem?: string;
  readonly answer?: LaunchProblem;
  readonly continuing: boolean;
  readonly offersWorktreeUpdate: boolean;
};

export type AttemptEvidence = "unread" | "unanswered" | "unreadable" | "read";

// What the developer can do from Startup recovery.
export type RecoveryActions = {
  readonly continueStartup: (attempt: AttemptObservation) => void;
  readonly updateWorktreeAndRetry: (attempt: AttemptObservation) => void;
  // The developer found no session of an unconfirmed cloud start.
  readonly confirmNoSession: (attempt: AttemptObservation) => void;
  readonly recheckStartups: (attempt?: AttemptObservation) => void;
};

export type StartupRecoveries = RecoveryActions & {
  recoveriesOf(sourceId: string): readonly StartupRecoveryItem[];
  readonly attemptEvidence: AttemptEvidence;
};

type Continuation =
  { readonly kind: "continuing"; readonly after: number } | LaunchProblem;

export function useStartupRecovery({
  known,
  hostOperations,
  unacknowledged,
  attemptEvidence,
  answeredAsk,
  asksSoFar,
  shown,
  storyStartupOf,
  reread,
  readAfresh,
}: {
  readonly known: readonly AttemptObservation[];
  readonly hostOperations: HostOperations;
  readonly unacknowledged: readonly Unacknowledged[];
  readonly attemptEvidence: AttemptEvidence;
  readonly answeredAsk: number;
  readonly asksSoFar: () => number;
  readonly shown: ShownSnapshot | undefined;
  readonly storyStartupOf: (
    sourceId: string,
    identity: string,
  ) => StoryStartup | undefined;
  readonly reread: () => void;
  readonly readAfresh: () => void;
}): StartupRecoveries {
  const {
    values: continuations,
    set: settle,
    clear: clearContinuations,
  } = useKeyedState<Continuation>();

  useEffect(() => {
    for (const [id, continuation] of continuations)
      if (
        continuation.kind === "continuing" &&
        continuation.after < answeredAsk
      )
        settle(id, undefined);
  }, [continuations, answeredAsk, settle]);

  // Asks for `attempt` once; an answer that is no problem keeps it underway
  // until a later read shows what became of it.
  const beginRecovery = useCallback(
    (
      attempt: AttemptObservation,
      ask: (attempt: AttemptObservation) => Promise<LaunchProblem | undefined>,
    ) => {
      settle(attempt.id, {
        kind: "continuing",
        after: Number.POSITIVE_INFINITY,
      });
      void ask(attempt).then((problem) => {
        settle(
          attempt.id,
          problem ?? { kind: "continuing", after: asksSoFar() },
        );
        reread();
      });
    },
    [reread, settle, asksSoFar],
  );

  const itemOf = (
    key: string,
    cause: StartupRecoveryItem["cause"],
    {
      request,
      attempt,
      problem,
    }: Pick<StartupRecoveryItem, "request" | "attempt" | "problem">,
  ): StartupRecoveryItem => {
    const continuation = attempt && continuations.get(attempt.id);
    return {
      key,
      request,
      cause,
      ...(attempt === undefined ? {} : { attempt }),
      ...(problem === undefined ? {} : { problem }),
      ...(continuation === undefined || continuation.kind === "continuing"
        ? {}
        : { answer: continuation }),
      continuing: continuation?.kind === "continuing",
      offersWorktreeUpdate: worktreeUpdateNeeded(attempt),
    };
  };

  const recoveriesOf = (sourceId: string): readonly StartupRecoveryItem[] => {
    const listed = shown?.sourceId === sourceId ? shown.identities : undefined;
    const stories = storiesAsked(
      [
        ...known.map(({ request }) => request),
        ...unacknowledged.map(({ request }) => request),
      ],
      sourceId,
    );
    const items = stories.flatMap((identity) => {
      const startup = storyStartupOf(sourceId, identity);
      if (startup?.state === "needs-reconciliation")
        return [itemOf(identity, startup.cause ?? "uncertain", startup)];
      return startup?.state === "reconciling" &&
        (startup.problem !== undefined ||
          (listed !== undefined && !listed.includes(identity)))
        ? [itemOf(identity, "waiting", startup)]
        : [];
    });
    let latestAdHoc: AttemptObservation | undefined;
    for (const attempt of known) {
      const { request } = attempt;
      if (request.source !== sourceId) continue;
      if (request.workflow === "ad-hoc")
        latestAdHoc = laterAttempt(latestAdHoc, attempt);
    }
    const lostAdHoc = unacknowledged.find(
      ({ request }) =>
        request.source === sourceId && request.workflow === "ad-hoc",
    );
    if (lostAdHoc !== undefined)
      items.push(
        itemOf("ad-hoc", "unacknowledged", {
          request: lostAdHoc.request,
          problem: lostAdHoc.problem.explanation,
        }),
      );
    else if (latestAdHoc !== undefined && needsReconciliation(latestAdHoc))
      items.push(
        itemOf("ad-hoc", attemptCause(latestAdHoc), {
          request: latestAdHoc.request,
          attempt: latestAdHoc,
        }),
      );
    return items;
  };

  return {
    recoveriesOf,
    attemptEvidence,
    continueStartup: (attempt) => {
      beginRecovery(attempt, continueProblem);
    },
    updateWorktreeAndRetry: (attempt) => {
      beginRecovery(attempt, updateWorktreeProblem);
    },
    confirmNoSession: (attempt) => {
      beginRecovery(attempt, noSessionProblem);
    },
    recheckStartups: (attempt) => {
      clearContinuations();
      if (attempt === undefined || !launchVerifiable(attempt, hostOperations)) {
        reread();
        readAfresh();
        return;
      }
      void recheckProblem(attempt).then((problem) => {
        if (problem !== undefined) settle(attempt.id, problem);
        reread();
        readAfresh();
      });
    },
  };
}
