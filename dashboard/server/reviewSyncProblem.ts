import { GhFailure } from "./ghFailure.ts";
import { GitFailure, gitProblem } from "./gitRunner.ts";
import type { ConfirmedOriginTrunk } from "./originTrunkConfirmation.ts";
import { originDidNotAnswer } from "./reviewRepository.ts";

// Review shows Git's first complaint before its generic remote trailer.
const refusalLine = (failure: GitFailure) =>
  failure.firstDiagnostic ??
  failure.stderr.split("\n").find((line) => /^(fatal|error):/.test(line)) ??
  gitProblem(failure);

export const unverifiedRef = (ref: string) =>
  `origin's ${ref} could not be verified`;

export function unconfirmedTrunkProblem(
  ref: string,
  trunk: Exclude<ConfirmedOriginTrunk, { kind: "verified" }>,
): string {
  if (trunk.kind === "unavailable" && trunk.failure !== undefined)
    return refusalLine(trunk.failure);
  return unverifiedRef(trunk.kind === "rejected" ? (trunk.branch ?? ref) : ref);
}

export function reviewSyncProblem(
  ref: string,
  error: unknown,
  seconds: number,
): string {
  if (!(error instanceof GhFailure)) return gitProblem(error);
  if (error.reason.kind === "timed-out") return originDidNotAnswer(seconds);
  return error.cause instanceof GitFailure
    ? refusalLine(error.cause)
    : unverifiedRef(ref);
}
