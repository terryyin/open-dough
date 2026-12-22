// What became of a backlog reorder conflict this page handed to a session
// (`./launchAttempts.ts`), and how the launch behind a lost answer is found
// again.

import type { LaunchProblem } from "./agentLaunchClient.ts";
import type { AttemptObservation } from "./launchOutcome.ts";
import {
  problemOf,
  type LatestObservation,
  type PageAttempt,
} from "./pageAttempt.ts";
import {
  latestConflictAttempt,
  reorderConflictOf,
} from "./reorderConflictAttempts.ts";

export type ReorderConflictHandOver =
  | { readonly kind: "starting" }
  // Its task is published, whether or not its session started.
  | { readonly kind: "taken" }
  // Its answer was lost, or it stopped without telling whether it published
  // its task, so a task may exist.
  | { readonly kind: "unsettled" }
  // It created no task.
  | LaunchProblem;

const notListed: LaunchProblem = {
  kind: "failed",
  explanation:
    "The answer to this start was lost, and this machine shows no such start. Try again.",
};

// `page` once a read asked after its lost answer answered: a conflict's
// attempt that `observed` lists, on whatever host, is followed as an accepted
// one; any other lost answer is a problem.
export function afterLostAnswer(
  page: PageAttempt,
  observed: readonly AttemptObservation[],
  answeredAsk: number,
): PageAttempt {
  if (page.kind !== "unacknowledged" && page.kind !== "unlisted") return page;
  if (page.kind === "unacknowledged" && page.lostAfter >= answeredAsk)
    return page;
  const { request, problem } = page;
  if (reorderConflictOf(request) === undefined) return problem;
  const attempt = latestConflictAttempt(request, observed);
  if (attempt !== undefined)
    return {
      kind: "accepted",
      attempt,
      onLaunched: () => undefined,
      acceptedAfter: answeredAsk - 1,
    };
  return page.kind === "unlisted"
    ? page
    : { kind: "unlisted", request, problem };
}

// Read from the latest observation also after the launch settled, because its
// continuation can still publish the task or settle for another reason.
export function handOverOf(
  page: PageAttempt | undefined,
  latest: LatestObservation,
): ReorderConflictHandOver | undefined {
  if (page === undefined) return undefined;
  if (page.kind === "submitting") return { kind: "starting" };
  if (page.kind === "unacknowledged") return { kind: "unsettled" };
  if (page.kind === "unlisted") return notListed;
  if (page.kind !== "accepted" && page.kind !== "settled") return page;
  const { publication, outcome, running } = latest(
    page.attempt,
    page.acceptedAfter,
  );
  if (publication.kind === "published") return { kind: "taken" };
  if (outcome === undefined)
    return { kind: running ? "starting" : "unsettled" };
  if (publication.kind === "unknown") return { kind: "unsettled" };
  return outcome.kind === "launched" ? undefined : problemOf(outcome);
}
