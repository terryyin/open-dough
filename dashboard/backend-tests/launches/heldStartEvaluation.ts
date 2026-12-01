// A reporting execution naming its queued next story, evaluated through the
// production automatic start (`../../server/automaticStart.ts`) with typed
// backlog and CI judgments and a counting acceptance collaborator. Shared by
// the held-start inbox specs.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { sessionPolicy } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-policy.mjs";
import {
  startNextStory,
  type AutomaticStartInputs,
} from "../../server/automaticStart.ts";
import type { BaseCiJudgment } from "../../server/baseCiNearest.ts";
import type { PublishedEntry } from "../../server/completionClosure.ts";
import { keepAttempt } from "../../server/launchAttemptStore.ts";
import type { Acceptance, LaunchAttemptRecord } from "../../src/agentLaunch.ts";

export const reportedAt = "2026-11-30T09:15:00.000Z";
export const nextStory =
  "SEED-366#tell-the-developer-why-an-automatic-start-was-held";
export const title = "Tell the developer why an automatic start was held";
export const failedRevision = "6b81e1d886772961cb29ff71ab82a635d9c2b0b4";
export const runUrl = "https://github.com/terryyin/open-dough/actions/runs/7";
export const failedTrunk: BaseCiJudgment = {
  state: "failed",
  revision: failedRevision,
  subject: "Hold an automatic start on a failed trunk build",
  laterWithoutResult: 0,
  runUrl,
};
export const passingTrunk: BaseCiJudgment = {
  state: "pass",
  revision: failedRevision,
  subject: "Hold an automatic start on a failed trunk build",
  laterWithoutResult: 0,
};

export function reportingAttempt(): LaunchAttemptRecord {
  return makeMe.anAcceptedAttempt
    .requesting(
      makeMe.aLaunchRequest
        .executing({ identity: "SEED-366#continue-a-ready", title: "Continue" })
        .withPolicy(
          sessionPolicy({ tracking: "one-shot", landing: "auto-land" }),
        )
        .please(),
    )
    .acceptedAt(reportedAt)
    .withCompletion(
      makeMe.aCompletionReport
        .receivedAt(reportedAt)
        .namingNext(nextStory)
        .please(),
    )
    .please();
}

export interface Evaluation {
  readonly reporting: LaunchAttemptRecord;
  readonly accepts: number;
}

// Keeps a reporting execution naming the queued next story and evaluates it.
export async function evaluated(
  setup: {
    enabled?: boolean;
    trunk?: BaseCiJudgment;
    backlog?: readonly PublishedEntry[];
    acceptance?: (request: { title: string }) => Promise<Acceptance>;
  } = {},
): Promise<Evaluation> {
  const reporting = reportingAttempt();
  await keepAttempt(reporting);
  let accepts = 0;
  const inputs: AutomaticStartInputs = {
    enabled: setup.enabled ?? true,
    source: makeMe.aPublishedSource.openDough.please(),
    accept(...[, request]) {
      accepts += 1;
      return (setup.acceptance ?? (() => Promise.reject(new Error("none"))))(
        request as { title: string },
      );
    },
    baseCi: () => Promise.resolve(setup.trunk ?? failedTrunk),
    backlog: () =>
      Promise.resolve(
        setup.backlog ?? [{ identity: nextStory, title, list: "Backlog list" }],
      ),
  };
  await startNextStory(reporting.id, inputs);
  return { reporting, accepts };
}

const nextExecutionAccepted = () =>
  makeMe.anAcceptedAttempt
    .requesting(
      makeMe.aLaunchRequest.executing({ identity: nextStory, title }).please(),
    )
    .acceptedAt(reportedAt);

// The next story's execution as its start accepts it.
export function nextExecution(): LaunchAttemptRecord {
  return nextExecutionAccepted().please();
}

// The same execution once its start script refused it at `at`.
export function refusedNextExecution(
  explanation: string,
  at: string,
): LaunchAttemptRecord {
  return nextExecutionAccepted()
    .ended({ kind: "failed", reason: "start-refused", explanation })
    .settledAt(at)
    .please();
}

// An acceptance that keeps the given execution and answers it started.
export function accepting(execution: LaunchAttemptRecord) {
  return async (): Promise<Acceptance> => {
    await keepAttempt(execution);
    return {
      kind: "accepted",
      attempt: makeMe.anAttemptObservation
        .of(execution)
        .owned(true)
        .running(execution.outcome === undefined)
        .please(),
    };
  };
}
