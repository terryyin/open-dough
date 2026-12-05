// A failed read of an inherited CI source (ci-excluded-revision.mjs) is one
// poll error in the observer's consecutive-error count, beside a failed
// listing and a failed failure inspection.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { githubApi } from "./github-actions-api-test-fixtures.mjs";
import { run } from "./watch-ci-test-fixtures.mjs";
import { InheritedSourceReadFailed } from "../../../src/skills/dough-execute-plan/scripts/ci-excluded-revision.mjs";
import { watchCiExecution } from "../../../src/skills/dough-execute-plan/scripts/watch-ci-execution.mjs";

// Observes with coverage whose source read fails on the polls `failing`
// names, until observation ends by itself or `lastPoll` is reached.
async function observeSourceReads({ failing, lastPoll, gh = () => [] }) {
  const events = [];
  const controller = new AbortController();
  let polls = 0;
  await watchCiExecution({
    repo: "example/example",
    branch: "main",
    signal: controller.signal,
    emit: (event) => events.push(event),
    sleep: async () => undefined,
    gh: githubApi(gh),
    observeCoverage: async () => {
      polls += 1;
      if (polls === lastPoll) controller.abort();
      if (failing(polls))
        throw new InheritedSourceReadFailed(new Error(`HTTP 502 at ${polls}`));
      return [];
    },
  });
  return { events, polls };
}

test("a third consecutive failed source read ends observation with the read's error, after each poll's failure inspection still reported and succeeded", async () => {
  const { events, polls } = await observeSourceReads({
    failing: () => true,
    gh: ({ kind }) =>
      kind === "runs"
        ? [run({ conclusion: "failure" })]
        : {
            jobs: [
              makeMe.aGitHubJob
                .withFacts({ databaseId: 101, conclusion: "failure" })
                .please(),
            ],
          },
  });

  assert.equal(polls, 3);
  assert.deepEqual(
    events.map(({ type, reason, cause }) => ({ type, reason, cause })),
    [
      { type: "CI_FAILURE", reason: undefined, cause: undefined },
      {
        type: "CI_MONITOR_UNAVAILABLE",
        reason: "HTTP 502 at 3",
        cause: "observation_error",
      },
    ],
  );
});

test("a poll whose source reads all succeeded resets the count of failed source reads", async () => {
  const { events, polls } = await observeSourceReads({
    failing: (poll) => poll !== 3,
    lastPoll: 6,
  });

  assert.equal(polls, 6);
  assert.deepEqual(events, []);
});
