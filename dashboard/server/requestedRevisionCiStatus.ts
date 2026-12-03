// Requested-revision CI status for a story comparison endpoint: Skipped or
// Cancelled as the provider reported it, or No build when the listed attempts
// hold no exact run — named beside the build whose proof the endpoint uses
// (ADR 0008). Proof selection stays elsewhere (`./baseCiRevisionLookup.ts`).
import { shortSha } from "../src/baseCiWording.ts";
import type { RequestedRevisionCiStatus } from "../src/storyCiComparison.ts";
import { newestRunFor, type ListedRun } from "./baseCiNearest.ts";

function newestCompletedConclusion(
  runs: readonly ListedRun[],
  sha: string,
): string | null | undefined {
  const newest = newestRunFor(runs, sha);
  if (newest === undefined || newest.status !== "completed") return undefined;
  return newest.conclusion;
}

// Status of `requestedSha` itself when it does not supply the timed build the
// endpoint shows.
export function requestedRevisionCiStatus(
  requestedSha: string,
  runsAtRequested: readonly ListedRun[],
): RequestedRevisionCiStatus {
  const conclusion = newestCompletedConclusion(runsAtRequested, requestedSha);
  if (conclusion === "skipped")
    return {
      kind: "skipped",
      explanation: `Skipped at ${shortSha(requestedSha)} (CI reported the run as skipped).`,
    };
  if (conclusion === "cancelled" || conclusion === "timed_out")
    return {
      kind: "cancelled",
      explanation:
        conclusion === "timed_out"
          ? `Timed out at ${shortSha(requestedSha)}.`
          : `Cancelled at ${shortSha(requestedSha)}.`,
    };
  return {
    kind: "no-build",
    explanation: `No build at ${shortSha(requestedSha)}: CI has no run for this revision.`,
  };
}
