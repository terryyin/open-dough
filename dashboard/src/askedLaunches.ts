// The launches this page asked for (`./launchAttempts.ts`), each kept under
// its key (`./pageAttempt.ts`) and followed until its answer settles: the
// local service's acceptance answer, then the accepted attempt followed
// through the machine's attempts and sessions. A launched outcome is
// presented by the action that asked for it (`onLaunched`) once its record is
// listed; a failed or uncertain one stays beside that action. A settled
// attempt keeps its key until that action asks again. A lost answer
// is only a problem once a read asked after it answered, which shows any
// attempt the service accepted; a reorder conflict's is then followed
// (`./reorderConflictLaunches.ts`). An accepted attempt that such a read no
// longer carries can be read by its retained attempt ID.

import { useCallback, useEffect } from "react";
import {
  storyOf,
  type AgentLaunchRequest,
  type AttemptObservation,
  type LaunchWithState,
} from "./agentLaunch.ts";
import type { requestAgentAcceptance } from "./agentLaunchClient.ts";
import { withAttachmentClaims } from "./launchAttachmentClient.ts";
import { useKeyedState } from "./keyedState.ts";
import type { MachineReadSource } from "./machineReadSource.ts";
import type { StartAnswer } from "./useLaunchConfirmation.tsx";
import {
  answeredAttempt,
  type OnLaunched,
  type PageAttempt,
} from "./pageAttempt.ts";
import { afterLostAnswer } from "./reorderConflictLaunches.ts";
import { historyKeysNaming } from "./sessionHistory.ts";
import {
  useHistoryNeed,
  type PageSessionHistory,
} from "./sessionHistoryNeeds.ts";
import { sessionKey } from "./sessionReference.ts";
import { useFollowedAttempts } from "./followedAttempts.ts";

export function useAskedLaunches({
  accept,
  observed,
  readRetainedAttempt,
  records,
  history,
  answeredAsk,
  asksSoFar,
  reread,
}: {
  readonly accept: typeof requestAgentAcceptance;
  readonly observed: readonly AttemptObservation[];
  readonly readRetainedAttempt: MachineReadSource["readRetainedAttempt"];
  readonly records: readonly LaunchWithState[];
  readonly history: Pick<PageSessionHistory, "state">;
  // Which read of the machine's sessions, counted as asked, answered
  // latest, and how many were asked so far.
  readonly answeredAsk: number;
  readonly asksSoFar: () => number;
  readonly reread: () => void;
}) {
  const { values: pages, set: setPage } = useKeyedState<PageAttempt>();
  // A followed launch's session can be marked Done elsewhere before it is
  // listed here.
  useHistoryNeed(
    history,
    [...pages.values()].flatMap((page) =>
      page.kind === "accepted"
        ? historyKeysNaming(page.attempt.request.source, {
            identity: storyOf(page.attempt.request),
            reference: page.attempt.reporting?.reference,
          })
        : [],
    ),
  );
  const resolved = useFollowedAttempts(
    pages,
    observed,
    answeredAsk,
    readRetainedAttempt,
  );

  // The latest observation of an attempt: as the machine's sessions last
  // answered it, else as its retained read did, or as accepted when no read has
  // named it yet.
  const latest = useCallback(
    (attempt: AttemptObservation, acceptedAfter: number) =>
      answeredAsk <= acceptedAfter
        ? attempt
        : (observed.find((read) => read.id === attempt.id) ??
          resolved.get(attempt.id) ??
          attempt),
    [answeredAsk, observed, resolved],
  );

  useEffect(() => {
    for (const [key, page] of pages) {
      const found = afterLostAnswer(page, observed, answeredAsk);
      if (found !== page) setPage(key, found);
      if (page.kind !== "accepted") continue;
      const attempt = latest(page.attempt, page.acceptedAfter);
      const { outcome } = attempt;
      if (outcome === undefined) continue;
      const settled: PageAttempt = {
        kind: "settled",
        attempt: { ...attempt, outcome },
        acceptedAfter: page.acceptedAfter,
      };
      if (outcome.kind !== "launched") {
        setPage(key, settled);
        continue;
      }
      const record = records.find(
        (listed) => sessionKey(listed.session) === sessionKey(outcome.session),
      );
      if (record === undefined) continue;
      setPage(key, settled);
      page.onLaunched(record);
    }
  }, [pages, latest, observed, records, setPage, answeredAsk]);

  // Asks the local service to accept `request`, kept under `key`. Image files
  // from the dialog are claimed first so the JSON accept names only claim ids.
  const launch = useCallback(
    async (
      key: string,
      request: AgentLaunchRequest,
      onLaunched: OnLaunched,
      attachTerminal = false,
      images?: readonly File[],
    ): Promise<StartAnswer> => {
      setPage(key, { kind: "submitting", request });
      let accepted: AgentLaunchRequest;
      try {
        accepted = await withAttachmentClaims(request, images);
      } catch (error) {
        setPage(key, {
          kind: "failed",
          explanation: `${error instanceof Error ? error.message : "An attached image could not be uploaded."} Nothing was launched.`,
        });
        return false;
      }
      const answer = await accept(accepted, attachTerminal);
      // Nothing started: the dialog asks the developer to confirm.
      if (
        answer.kind === "existing-changes" ||
        answer.kind === "base-ci" ||
        answer.kind === "stop-unconfirmed"
      ) {
        setPage(key, undefined);
        return answer;
      }
      setPage(key, answeredAttempt(answer, accepted, onLaunched, asksSoFar()));
      reread();
      return answer.kind === "accepted";
    },
    [accept, setPage, reread, asksSoFar],
  );

  return { pages, latest, launch };
}
