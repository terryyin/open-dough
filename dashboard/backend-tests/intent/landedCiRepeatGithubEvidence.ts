import {
  apiRun,
  githubApi,
  githubRequest,
} from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { GithubRepeatRequest } from "../../server/ciFollowUpStore.ts";
import type { LandedProofRead } from "../../server/landedCiCollectedProof.ts";
import type { CiProofRun } from "../../src/ciProof.ts";

type RepeatFacts = {
  readonly seconds: number;
  readonly status?: "in_progress";
  readonly conclusion?: string | null | undefined;
  readonly full?: boolean;
};

export type GithubEvidence = {
  readonly original: GithubRepeatRequest;
  readonly repeat?: RepeatFacts;
};

export function heldGithubReads(runs: ReadonlyMap<number, GithubEvidence>) {
  return githubApi((request: ReturnType<typeof githubRequest>) => {
    if (request.runId === undefined)
      throw new Error(`Unexpected provider read: ${request.kind}`);
    const evidence = runs.get(request.runId);
    if (evidence === undefined)
      throw new Error(`Unexpected run: ${String(request.runId)}`);
    const { original, repeat } = evidence;
    const later =
      request.kind === "run" ? repeat !== undefined : request.attempt === 2;
    const startedAt = later
      ? "2026-11-10T07:00:00.000Z"
      : original.original.startedAt;
    if (startedAt === undefined)
      throw new Error("The kept attempt needs its start time");
    const completedAt =
      later && repeat !== undefined
        ? new Date(Date.parse(startedAt) + repeat.seconds * 1000).toISOString()
        : original.original.completedAt;
    if (completedAt === undefined)
      throw new Error("The kept attempt needs its completion time");
    const run = makeMe.aCiRun
      .with({
        databaseId: request.runId,
        headSha: original.original.revision,
        workflowId: original.workflowId,
        attempt: later ? 2 : 1,
        startedAt,
        completedAt,
        ...(later && repeat?.status !== undefined
          ? { status: repeat.status }
          : {}),
      })
      .please();
    const observed =
      later && repeat !== undefined && "conclusion" in repeat
        ? { ...run, conclusion: repeat.conclusion }
        : run;
    if (request.kind === "run") return observed;
    if (request.kind === "attempt") return apiRun(observed);
    if (request.kind !== "jobs")
      throw new Error(`Unexpected run read: ${request.kind}`);
    return {
      jobs:
        later && repeat?.full !== false
          ? original.originalJobs.map((job) =>
              makeMe.aGitHubJob
                .withFacts({
                  ...job,
                  databaseId: job.databaseId + 1,
                  started_at: startedAt,
                  completed_at: completedAt,
                })
                .please(),
            )
          : original.originalJobs,
    };
  });
}

export const proofOf = (subject: CiProofRun) =>
  makeMe.aCiProof
    .forRun(subject)
    .entries([makeMe.aCiProofEntry.at("proof").counting(1).please()])
    .please();

export const heldRepeatProof: LandedProofRead = (...[, subject]) => {
  if (!("runAttempt" in subject))
    return Promise.reject(new Error("Expected a GitHub proof subject"));
  return Promise.resolve(proofOf(subject));
};
