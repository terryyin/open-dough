// What this page keeps of a launch it asked for (`./launchAttempts.ts`),
// under the work item's workflow, the project's ad hoc key or a reorder
// conflict's, and what the asking action shows of it: still starting, or a
// settled problem (an unacknowledged one included). A launched outcome shows
// nothing here; its record is presented instead.

import type {
  AgentLaunchRequest,
  AttemptObservation,
  AttemptOutcome,
  LaunchWithState,
  LaunchWorkflow,
} from "./agentLaunch.ts";
import type { AcceptanceAnswer, LaunchProblem } from "./agentLaunchClient.ts";
import { followUpSourceKey, type FollowUpSource } from "./followUpRequest.ts";
import type { ReorderConflict } from "./reorderConflictRequest.ts";

// A launch the developer asked for from this page that has no record:
// still starting (asked and unanswered, or accepted and unsettled), or
// answered without a confirmed session.
export type LaunchAttempt = { readonly kind: "starting" } | LaunchProblem;

// Presents the record of a launch this page asked for, once its session is
// listed.
export type OnLaunched = (record: LaunchWithState) => void;

export type PageAttempt =
  | { readonly kind: "submitting"; readonly request: AgentLaunchRequest }
  // Answered with no answer this page can trust: until a read of the
  // machine's attempts asked after the first `lostAfter` reads answers,
  // whether the service accepted it is unknown.
  | {
      readonly kind: "unacknowledged";
      readonly request: AgentLaunchRequest;
      readonly problem: LaunchProblem;
      readonly lostAfter: number;
    }
  // A reorder conflict's lost answer that a later read did not show accepted.
  // A read that shows it after all is followed (`./reorderConflictLaunches.ts`).
  | {
      readonly kind: "unlisted";
      readonly request: AgentLaunchRequest;
      readonly problem: LaunchProblem;
    }
  // Accepted once the first `acceptedAfter` reads were asked: a read asked
  // after them that no longer carries it shows it no longer needs attention.
  | {
      readonly kind: "accepted";
      readonly attempt: AttemptObservation;
      readonly onLaunched: OnLaunched;
      readonly acceptedAfter: number;
    }
  // Settled, as `attempt` says; its publication outlives its launch, as the
  // asking action may still have to read what became of its task.
  | {
      readonly kind: "settled";
      readonly attempt: AttemptObservation & {
        readonly outcome: AttemptOutcome;
      };
      readonly acceptedAfter: number;
    }
  | LaunchProblem;

export const attemptKey = (
  sourceId: string,
  identity: string,
  workflow: LaunchWorkflow | "ad-hoc",
) => JSON.stringify([sourceId, identity, workflow]);

// An ad hoc launch has no work item, so its attempt is the project's alone,
// or, for a follow-up, the project's and the source's it follows up, so the
// project row's Start session and each entry's Follow up stay apart.
export const adHocKey = (sourceId: string, followUp?: FollowUpSource) =>
  attemptKey(
    sourceId,
    followUp === undefined ? "" : followUpSourceKey(followUp),
    "ad-hoc",
  );

// A backlog reorder conflict's attempt is that conflict's alone, so it never
// shows as the project row's Start session or an entry's Follow up.
export const reorderConflictKey = (
  sourceId: string,
  { baseRevision, identities, incoming }: ReorderConflict,
) =>
  attemptKey(
    sourceId,
    JSON.stringify(["reorder-conflict", baseRevision, incoming, identities]),
    "ad-hoc",
  );

// The problem an accepted attempt settled to without a session.
export function problemOf(
  outcome: Exclude<AttemptOutcome, { kind: "launched" }>,
): LaunchProblem {
  if (outcome.kind === "existing-changes")
    return {
      kind: "failed",
      explanation:
        "The execution checkout holds changes this start did not confirm, so nothing was started. Start again to review them.",
    };
  if (outcome.kind === "base-ci")
    return {
      kind: "failed",
      explanation:
        "The origin target's CI was not a pass and this start did not confirm that judgment, so nothing was started. Start again to review it.",
    };
  return outcome;
}

// The latest observation of an attempt this page had accepted.
export type LatestObservation = (
  attempt: AttemptObservation,
  acceptedAfter: number,
) => AttemptObservation;

// The attempt this page had accepted, as last observed: undefined until its
// launch is accepted, and when it was refused or its answer lost.
export const acceptedAttempt = (
  page: PageAttempt | undefined,
  latest: LatestObservation,
): AttemptObservation | undefined =>
  page?.kind === "accepted" || page?.kind === "settled"
    ? latest(page.attempt, page.acceptedAfter)
    : undefined;

// What the asking action shows of `page`, an accepted one as its latest
// observation (`latest`) says and a settled one as it settled.
export function shownAttempt(
  page: PageAttempt | undefined,
  latest: LatestObservation,
): LaunchAttempt | undefined {
  if (page === undefined) return undefined;
  if (page.kind === "submitting") return { kind: "starting" };
  if (page.kind === "unacknowledged" || page.kind === "unlisted")
    return page.problem;
  if (page.kind !== "accepted" && page.kind !== "settled") return page;
  const { outcome } =
    page.kind === "settled"
      ? page.attempt
      : latest(page.attempt, page.acceptedAfter);
  if (outcome === undefined) return { kind: "starting" };
  return outcome.kind === "launched" ? undefined : problemOf(outcome);
}

// What this page keeps of a launch once its acceptance was answered (but
// for existing changes, which the dialog asks about), once the first `asked`
// reads were asked: the accepted attempt it follows, a lost answer still to
// check against a read asked after them, or the problem answered.
export function answeredAttempt(
  answer: Exclude<
    AcceptanceAnswer,
    | { kind: "existing-changes" }
    | { kind: "base-ci" }
    | { kind: "stop-unconfirmed" }
  >,
  request: AgentLaunchRequest,
  onLaunched: OnLaunched,
  asked: number,
): PageAttempt {
  if (answer.kind === "accepted")
    return {
      kind: "accepted",
      attempt: answer.attempt,
      onLaunched,
      acceptedAfter: asked,
    };
  const problem = { kind: answer.kind, explanation: answer.explanation };
  return answer.kind === "uncertain" && answer.unacknowledged === true
    ? { kind: "unacknowledged", request, problem, lostAfter: asked }
    : problem;
}

// A launch whose answer this page lost, not yet checked against a read.
export type Unacknowledged = Extract<PageAttempt, { kind: "unacknowledged" }>;

// The requests this page submitted and has no answer to yet, and the
// launches whose answer it lost.
export type AskedRequests = {
  readonly submitting: readonly AgentLaunchRequest[];
  readonly unacknowledged: readonly Unacknowledged[];
};

export function askedRequests(pages: readonly PageAttempt[]): AskedRequests {
  return {
    submitting: pages.flatMap((page) =>
      page.kind === "submitting" ? [page.request] : [],
    ),
    unacknowledged: pages.flatMap((page) =>
      page.kind === "unacknowledged" ? [page] : [],
    ),
  };
}
