// GitHub owns the exact-attempt reads and its full workflow rerun request.
import type {
  readGitHubActions,
  repeatGitHubWorkflow,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/ci-github-actions.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import { observeRepeat } from "./ciFollowUpObservation.ts";
import { prepareCiRepeat } from "./ciFollowUpRequest.ts";
import type { RepeatProvider } from "./ciFollowUpProvider.ts";
import type { LandedProofRead } from "./landedCiCollectedProof.ts";

type GithubRepeatServices = {
  readonly gh: typeof readGitHubActions;
  readonly repeat: typeof repeatGitHubWorkflow;
  readonly readProof: LandedProofRead;
};

export function githubRepeatProvider(
  source: PublishedSource,
  workflow: string,
  { gh, repeat, readProof }: GithubRepeatServices,
): RepeatProvider {
  return {
    preparationFailure:
      "Original workflow or attempt evidence could not be read; automatic repeat is unverified",
    prepare: (decision, signal) =>
      prepareCiRepeat(source, workflow, decision, signal, gh),
    async submit(request, signal) {
      if (request.provider !== "github")
        throw new Error("Expected a GitHub repeat request");
      const runId = request.original.runId;
      if (runId === undefined)
        throw new Error("The original run identity is incomplete");
      const submission = await repeat(
        { repository: request.repository, runId },
        signal,
      );
      const explanation =
        submission.kind === "accepted"
          ? "Full repeat accepted; no later CI attempt has been observed"
          : `${submission.kind === "refused" ? "CI repeat request refused" : "Request acceptance is uncertain"}: ${submission.reason}${submission.status === undefined ? "" : ` (HTTP ${submission.status})`}`;
      return { kind: submission.kind, explanation };
    },
    observe: (request, signal) => {
      if (request.provider !== "github")
        throw new Error("Expected a GitHub repeat request");
      return observeRepeat(source, request, signal, gh, readProof);
    },
  };
}
