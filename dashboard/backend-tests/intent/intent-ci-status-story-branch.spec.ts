// Intent's story-branch CI status (../../server/intentCiStatusRead.ts)
// demands the exact branch from the mounted project refresh, outside the
// Board's watch, and reads its first parents from Review: a trunk run on a
// shared ancestor counts, a push changes the judgment, a confirmed deletion
// is unpublished and an unreachable origin is unread. GitHub is asked only
// for runs (SEED-435#read-published-ci-inputs-from-local-git slice 3).

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, expect, test } from "vitest";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import {
  keepingOrigin,
  type PublishedOriginAnswerer,
} from "../../test-support/support/publishedRepository.ts";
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
  judged,
  runUrl,
  trunkCiAncestry,
} from "../../test-support/support/trunkCiAnswers.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { heldUploadPack } from "../support/heldUploadPack.ts";

const branch = "codex/off-board-story";
const storyRun = "https://ci.invalid/runs/story";

// Commits `message` on `parent` in `origin` and publishes it as `branch`.
function pushStory(origin: string, parent: string, message: string): string {
  const sha = execFileSync(
    "git",
    [
      "-C",
      origin,
      "commit-tree",
      `${parent}^{tree}`,
      "-p",
      parent,
      "-m",
      message,
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: fixtureCommitter.name,
        GIT_AUTHOR_EMAIL: fixtureCommitter.email,
        GIT_COMMITTER_NAME: fixtureCommitter.name,
        GIT_COMMITTER_EMAIL: fixtureCommitter.email,
      },
    },
  ).trim();
  publishBranch(origin, branch, sha);
  return sha;
}

const runsOnce = [
  "actions-runs codex/off-board-story",
  "actions-runs main",
  "actions-workflow",
];

// The mounted server, the trunk it publishes with a passing trunk run, the
// runs each branch has, and Review counting origin's upload-packs unheld.
// Review's remote is the origin directory itself; moving it to `away`
// leaves origin unreachable.
let server: DashboardServer;
let fixture: string;
let review: string;
let away: string;
let published: PublishedOriginAnswerer;
let runs: Record<string, CiRunAnswer[]>;
let pack: ReturnType<typeof heldUploadPack>;

beforeEach(async ({ onTestFinished }) => {
  fixture = mkdtempSync(path.join(tmpdir(), "ci-status-story-"));
  onTestFinished(() => {
    rmSync(fixture, { recursive: true, force: true });
  });
  published = publishes({ ancestry: trunkCiAncestry });
  away = `${published.origin}-away`;
  server = await startDashboardServer(developmentBoundary);
  review = homeReviewRepository(server.home);
  onTestFinished(async () => {
    await server.close();
    if (existsSync(away)) renameSync(away, published.origin);
    rmSync(review, { recursive: true, force: true });
  });
  runs = {
    main: [
      makeMe.aCiRun
        .with({ headSha: judged, conclusion: "success", url: runUrl })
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
  pack = heldUploadPack(fixture, review, published.origin, {
    heldFrom: Number.MAX_SAFE_INTEGER,
  });
});

const status = async () =>
  JSON.parse(
    (await readAt(server, `&intent=ci-status&judged=${branch}`)).body,
  ) as unknown;

test("a story branch outside the Board's watch is judged at its covered head, then changes, disappears and goes unread with origin", async () => {
  const board = await readAt(server, "");
  expect(board.status).toBe(200);
  const started = pushStory(
    published.origin,
    published.revision,
    "Start the story",
  );
  const before = server.github.calls.length;
  const boardCalls = pack.calls();

  // The shared trunk ancestor's run counts at the covered head.
  expect(await status()).toMatchObject({
    branch,
    state: "pass",
    revision: judged,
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
  const fixed = pushStory(published.origin, started, "Fix the story");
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
  publishBranch(published.origin, branch, undefined);
  expect(await status()).toMatchObject({
    branch,
    state: "unread",
    unpublished: true,
    freshness: "fresh",
  });

  // An unreachable origin gives unread evidence, not unpublished.
  pushStory(published.origin, published.revision, "Start the story");
  renameSync(published.origin, away);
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
