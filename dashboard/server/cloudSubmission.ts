// What a cloud launch submits, the instruction and the published-only checkout
// its client starts in, or the definite failure that leaves nothing submitted.
// The checkout is made before the launch wait starts, with a limit of its own,
// so a slow copy never takes the submission's time.
import type { LaunchResult } from "../src/agentLaunch.ts";
import type { HostedLaunch } from "../src/hostedLaunch.ts";
import type { StoryLaunchRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { cloudInstruction } from "./cloudInstruction.ts";
import { configuredLimit } from "./configuredLimit.ts";
import { gitProblem } from "./gitRunner.ts";
import { launchHost } from "./launchHosts.ts";
import { HostOperationFailure } from "./hostLaunch.ts";
import {
  submissionCheckout,
  type SubmissionCheckout,
} from "./submissionCheckout.ts";

export type CloudSubmission = {
  readonly checkout: SubmissionCheckout;
  readonly instruction: string;
};

// A submission with the launch its instruction names, which the launch record
// keeps and the submitting client does not need.
export type HostedSubmission = CloudSubmission & {
  readonly hostedLaunch: HostedLaunch;
};

// `launch` is the accepted attempt's id.
export async function cloudSubmission(
  source: PublishedSource,
  request: Pick<
    StoryLaunchRequest,
    "host" | "identity" | "workflow" | "cloudRevision"
  >,
  launch: string,
  closing: AbortSignal,
): Promise<
  | { readonly kind: "built"; readonly submission: HostedSubmission }
  | Extract<LaunchResult, { kind: "failed" }>
> {
  const limitMs = configuredLimit("DOUGH_SUBMISSION_CHECKOUT_MS", 120_000);
  const limit = AbortSignal.timeout(limitMs);
  try {
    const revision = request.cloudRevision;
    if (revision === undefined)
      throw new Error("The launch names no verified published revision.");
    const instruction = cloudInstruction(source, request, revision, launch);
    const checkout = await submissionCheckout(
      source,
      revision,
      AbortSignal.any([closing, limit]),
      launchHost(request.host)?.submissionFolder?.(source),
    );
    return {
      kind: "built",
      submission: { checkout, instruction, hostedLaunch: { id: launch } },
    };
  } catch (error) {
    const problem = limit.aborted
      ? `It took longer than ${String(limitMs / 1000)} seconds.`
      : gitProblem(error);
    return {
      kind: "failed",
      reason: "start-refused",
      explanation: `Could not prepare the published project for the cloud, so nothing was submitted. ${new HostOperationFailure(problem).message}`,
    };
  }
}
