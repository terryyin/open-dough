// Intent's story-branch CI status (../../server/intentCiStatusRead.ts)
// demands the exact branch from the mounted project refresh, outside the
// Board's watch, and reads its first parents from Review: a trunk run on a
// shared ancestor counts, a push changes the judgment, a confirmed deletion
// is unpublished and an unreachable origin is unread. GitHub is asked only
// for runs (SEED-435#read-published-ci-inputs-from-local-git slice 3).

import { renameSync, rmSync } from "node:fs";
import { expect, test } from "vitest";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import {
  commitDeclaredRevision,
  materializeRepository,
} from "../../../Distribution/tests/support/repository-fixture.mjs";
import {
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import { fixtureCommitter } from "../../test-support/support/publishedOrigin.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import {
  actionsRunsAnswer,
  actionsWorkflowAnswer,
  branchJudgmentCalls,
  type CiRunAnswer,
} from "../../test-support/support/baseCiActions.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import {
  runUrl,
  trunkCiHistory,
} from "../../test-support/support/trunkCiAnswers.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { heldUploadPack } from "../support/heldUploadPack.ts";

const branch = "codex/off-board-story";
const storyRun = "https://ci.invalid/runs/story";

const runsOnce = [
  "actions-runs codex/off-board-story",
  "actions-runs main",
  "actions-workflow",
];

test("a story branch outside the Board's watch is judged at its covered head, then changes, disappears and goes unread with origin", async ({
  onTestFinished,
}) => {
  const history = await materializeRepository(
    trunkCiHistory()
      .withRevision("started", {
        parents: ["published"],
        message: "Start the story",
      })
      .withBranch("main", "published")
      .withBranch(branch, "started")
      .please(),
  );
  onTestFinished(history.cleanup);
  const { login, published: trunk, started } = history.revisions;
  const { origin } = history;
  const published = publishes({}, { origin, revision: trunk });
  const server = await startDashboardServer(developmentBoundary);
  const review = homeReviewRepository(server.home);
  onTestFinished(async () => {
    await server.close();
    rmSync(review, { recursive: true, force: true });
  });
  const runs: Record<string, CiRunAnswer[]> = {
    main: [
      makeMe.aCiRun
        .with({ headSha: login, conclusion: "success", url: runUrl })
        .please(),
    ],
  };
  server.github.serve(
    everyRepository,
    keepingOrigin(async (call) => {
      const { request } = call;
      if (request.kind === "actions-workflow") return actionsWorkflowAnswer();
      if (request.kind === "actions-runs")
        return actionsRunsAnswer(runs[request.branch] ?? [], request.branch);
      return published(call);
    }, published),
  );
  const pack = heldUploadPack(history.fixture, review, origin, {
    heldFrom: Number.MAX_SAFE_INTEGER,
  });
  const status = async () =>
    JSON.parse(
      (await readAt(server, `&intent=ci-status&judged=${branch}`)).body,
    ) as unknown;

  const board = await readAt(server, "");
  expect(board.status).toBe(200);
  const before = server.github.calls.length;
  const boardCalls = pack.calls();

  // The shared trunk ancestor's run counts at the covered head.
  expect(await status()).toMatchObject({
    branch,
    state: "pass",
    revision: login,
    subject: "Add login",
    laterWithoutResult: 3,
    runUrl,
    runBranch: "main",
    freshness: "fresh",
  });
  // One advertisement for the trunk and the demanded branch, and the
  // transfer that keeps the branch head readable in Review.
  expect(pack.calls() - boardCalls).toBe(2);
  expect(branchJudgmentCalls(server.github.calls.slice(before))).toEqual(
    runsOnce,
  );

  // A push to the branch changes its judgment.
  const fixed = await commitDeclaredRevision(
    history.integration,
    { message: "Fix the story" },
    fixtureCommitter,
  );
  await git(
    history.integration,
    "push",
    "--quiet",
    "origin",
    `${fixed}:refs/heads/${branch}`,
  );
  runs[branch] = [
    makeMe.aCiRun
      .with({ headSha: fixed, conclusion: "failure", url: storyRun })
      .please(),
  ];
  expect(await status()).toMatchObject({
    branch,
    state: "failed",
    revision: fixed,
    subject: "Fix the story",
    laterWithoutResult: 0,
    runUrl: storyRun,
    runBranch: branch,
  });

  // A confirmed deletion gives the branch's unpublished result.
  publishBranch(origin, branch, undefined);
  expect(await status()).toMatchObject({
    branch,
    state: "unread",
    unpublished: true,
    freshness: "fresh",
  });

  // An unreachable origin gives unread evidence, not unpublished.
  publishBranch(origin, branch, started);
  renameSync(origin, `${origin}-away`);
  const unread = await status();
  expect(unread).toMatchObject({
    branch,
    state: "unread",
    reason: `The published head of ${branch} could not be verified`,
  });
  expect(unread).not.toHaveProperty("unpublished");
  // Runs by branch alone: no commit list or ref read for CI.
  expect(branchJudgmentCalls(server.github.calls.slice(before))).toEqual(
    [...runsOnce, ...runsOnce].sort(),
  );
});
