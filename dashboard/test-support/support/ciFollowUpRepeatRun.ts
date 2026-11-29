// The GitHub responses for a kept landing's original run and full repeat.
import {
  apiJob,
  apiRun,
} from "../../../Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { KeptBuild } from "../../server/landedCiObservation.ts";
import type { OriginAnswer } from "../originAnswers.ts";
import type { CiRunAnswer } from "./baseCiActions.ts";
import type { FakeGitHub, RepositoryAnswerer } from "./fakeGitHub.ts";
import type { GhRequest } from "./ghRequest.ts";
import {
  passedFrom,
  trunkActions,
  trunkRun,
  usableProofOf,
  type TrunkProofs,
} from "./landedCiTrunk.ts";
import { publishes } from "./publishedRepository.ts";
import { originMain } from "./sessionDialog.ts";
import type { StartOrigin } from "./startOrigin.ts";

export const json = (value: unknown, status = 200): OriginAnswer => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(value),
});

// The browser observes queued and completed replies for the full attempt 2.
type RepeatFacts = {
  readonly seconds?: number;
  readonly status?: "queued";
};

// Run `id` at `revision` with the `facts` of its first attempt, whose one job
// is `job`; a full repeat's job is the next one.
function providerRepeatRun(
  revision: string,
  id: number,
  facts: Partial<CiRunAnswer>,
) {
  const original = trunkRun(revision, id, facts);
  let current = original;
  const job = { databaseId: id * 10 + 1, name: "proof" };
  return {
    original,
    // The first attempt's one job.
    job,
    // The attempt the run stands at.
    latest: () => current,
    setRepeat: (facts: RepeatFacts) => {
      const { seconds = 106, ...rest } = facts;
      current = trunkRun(revision, id, {
        ...original,
        ...passedFrom("2026-11-10T07:00:00.000Z", seconds * 1000),
        attempt: 2,
        ...rest,
      });
    },
    // GitHub's answer to an exact read of this run or a request to rerun it,
    // undefined for any other request.
    answer: (request: GhRequest): OriginAnswer | undefined => {
      if (request.kind === "actions-workflow-rerun" && request.runId === id)
        return json({}, 201);
      if (request.kind === "actions-current-run" && request.runId === id)
        return json(apiRun(current));
      if (request.kind === "actions-run-attempt" && request.runId === id)
        return json(apiRun(request.attempt === 1 ? original : current));
      if (request.kind !== "actions-attempt-jobs" || request.runId !== id)
        return undefined;
      const run = request.attempt === 1 ? original : current;
      const repeated = request.attempt !== 1;
      const answered = makeMe.aGitHubJob
        .withFacts({
          databaseId: job.databaseId + (repeated ? 1 : 0),
          name: job.name,
          run_id: id,
          head_sha: revision,
          status: "completed",
          started_at: run.startedAt,
          completed_at: run.completedAt,
        })
        .please();
      return json({
        total_count: 1,
        jobs: [apiJob(answered as Parameters<typeof apiJob>[0])],
      });
    },
    // The CI proof GitHub keeps of the attempt the run stands at.
    proofs: (): TrunkProofs => {
      const observed = current.attempt === 1 ? original : current;
      const proof = {
        ...usableProofOf(observed),
        artifactId: id * 10 + (observed.attempt ?? 1),
      };
      return { [id]: proof };
    },
  };
}

// The build a machine keeps of `attempt`, a passed attempt of a run on `main`
// as the provider has it, with the CI `proof` kept of it.
export function keptAttempt(attempt: CiRunAnswer, proof: KeptBuild["proof"]) {
  const { id, startedAt, completedAt } = attempt;
  if (id === undefined || startedAt === undefined || completedAt === undefined)
    throw new Error("A kept attempt names its run and bounds.");
  return makeMe.aKeptBuild
    .with({
      revision: attempt.headSha,
      state: "pass",
      ...(attempt.url === undefined ? {} : { runUrl: attempt.url }),
      runId: id,
      runAttempt: attempt.attempt ?? 1,
      runBranch: "main",
      startedAt,
      completedAt,
      timingBasis: "attempt-start",
      proof,
      proofPending: false,
    })
    .please();
}

// The run that measured a story's landing at `revision` on `main`: workflow
// 7001's run `id`, whose first attempt passed in `seconds`.
export const storyLandingRun = (
  revision: string,
  id: number,
  seconds: number,
) =>
  providerRepeatRun(revision, id, {
    ...passedFrom("2026-11-10T06:00:00.000Z", seconds * 1000),
    workflowId: 7001,
    url: `https://github.com/terryyin/open-dough/actions/runs/${String(id)}`,
    headBranch: "main",
  });

// Once the run and trunk CI reads answer, let the committed origin answer
// the rest of the page's repository reads.
export function serveRepeatRun(
  github: FakeGitHub,
  origin: StartOrigin,
  run: ReturnType<typeof providerRepeatRun>,
): void {
  const before: RepositoryAnswerer | undefined = github.serve(
    "terryyin/open-dough",
    async (call) => {
      const exact = run.answer(call.request);
      if (exact !== undefined) return exact;
      const main = await originMain(origin);
      return (
        trunkActions([run.latest()], run.proofs())(call.argv) ??
        (before ?? publishes({ revision: main }))(call)
      );
    },
  );
}
