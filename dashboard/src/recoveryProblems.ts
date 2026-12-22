// What Startup recovery (`./startupRecoveries.ts`) asks the local service about
// one kept attempt, each answered as the problem that leaves the attempt
// needing the developer, or nothing once the service took it from there.
import type { AttemptObservation, VerifiedAnswer } from "./agentLaunch.ts";
import {
  requestAttemptContinuation,
  requestLaunchVerification,
  requestNoSession,
  requestUpdateWorktreeAndRetry,
  type AcceptanceAnswer,
  type LaunchProblem,
} from "./agentLaunchClient.ts";

function notAccepted(answer: AcceptanceAnswer): LaunchProblem | undefined {
  switch (answer.kind) {
    case "accepted":
      return undefined;
    case "existing-changes":
      return {
        kind: "failed",
        explanation:
          "The execution checkout holds changes this start did not confirm, so it was not continued. Review them in the execution checkout, then continue again.",
      };
    case "base-ci":
      return {
        kind: "failed",
        explanation:
          "The origin target's CI is not a pass, so this start was not continued from Startup recovery. Start a new execution when you are ready to confirm the base.",
      };
    case "stop-unconfirmed":
      return { kind: "failed", explanation: answer.explanation };
    default:
      return { kind: answer.kind, explanation: answer.explanation };
  }
}

const notSettled = (answer: VerifiedAnswer): LaunchProblem | undefined =>
  answer.kind === "settled"
    ? undefined
    : { kind: "uncertain", explanation: answer.explanation };

export const continueProblem = async (attempt: AttemptObservation) =>
  notAccepted(await requestAttemptContinuation(attempt));

export const updateWorktreeProblem = async (attempt: AttemptObservation) =>
  notAccepted(await requestUpdateWorktreeAndRetry(attempt));

export const noSessionProblem = async (attempt: AttemptObservation) =>
  notSettled(await requestNoSession(attempt));

export const recheckProblem = async (attempt: AttemptObservation) =>
  notSettled(await requestLaunchVerification(attempt));
