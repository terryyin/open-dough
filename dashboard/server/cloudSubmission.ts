// A cloud launch's published-only checkout, or the definite failure that
// leaves nothing submitted. It is made before the launch wait starts, with a
// limit of its own, so a slow copy never takes the submission's time.
import type { LaunchResult } from "../src/agentLaunch.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { configuredLimit } from "./configuredLimit.ts";
import { gitProblem } from "./gitRunner.ts";
import { HostOperationFailure } from "./hostLaunch.ts";
import {
  submissionCheckout,
  type SubmissionCheckout,
} from "./submissionCheckout.ts";

export async function cloudSubmission(
  source: PublishedSource,
  revision: string | undefined,
  closing: AbortSignal,
): Promise<
  | { readonly kind: "built"; readonly checkout: SubmissionCheckout }
  | Extract<LaunchResult, { kind: "failed" }>
> {
  const limitMs = configuredLimit("DOUGH_SUBMISSION_CHECKOUT_MS", 120_000);
  const limit = AbortSignal.timeout(limitMs);
  try {
    if (revision === undefined)
      throw new Error("The launch names no verified published revision.");
    const checkout = await submissionCheckout(
      source,
      revision,
      AbortSignal.any([closing, limit]),
    );
    return { kind: "built", checkout };
  } catch (error) {
    const problem = limit.aborted
      ? `It took longer than ${String(limitMs / 1000)} seconds.`
      : gitProblem(error);
    return {
      kind: "failed",
      reason: "start-refused",
      explanation: `Could not prepare a copy of the published project for the cloud, so nothing was submitted. ${new HostOperationFailure(problem).message}`,
    };
  }
}
