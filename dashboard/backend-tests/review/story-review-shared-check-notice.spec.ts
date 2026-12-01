// After a Board-shared confirmation, a Done Review reopen whose shared check
// fails or cannot verify origin's trunk or a watched story branch keeps the
// confirmed comparison, with a notice worded as the Review sync words its own
// failures.
import { renameSync } from "node:fs";
import { beforeAll, expect, test, vi } from "vitest";
import {
  commitDeclaredRevision,
  prepareRepository,
} from "../../../Distribution/tests/support/repository-fixture.mjs";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { GhFailure } from "../../server/ghFailure.ts";
import {
  completedThenTakenOnBranch,
  ordinaryTrunkModeCompletedHistory,
} from "../../test-support/support/completedStoryHistory.ts";
import { sharedRefresh } from "./sharedBoardRefreshCase.ts";
import { git } from "./verifiedOriginTrunkCase.ts";
import {
  readUntilClosed,
  refusingUploadPack,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

beforeAll(() => prepareRepository(ordinaryTrunkModeCompletedHistory()));

// A Review repository holding a recorded shared confirmation, whose next
// open asks origin again.
async function confirmedThenReopened() {
  const shared = await sharedRefresh(ordinaryTrunkModeCompletedHistory());
  const held = readUntilClosed(shared.pack.heldFifo);
  const opening = shared.openReview();
  releaseWhenFinished(shared.pack.releaseFifo, [opening]);
  await expect(held).resolves.toBe("held\n");
  await signalFifo(shared.pack.releaseFifo, true);
  await opening;
  vi.stubEnv("DOUGH_REVISION_CHECK_REUSE_MS", "0");
  const confirmed = await boardConfirmation(shared.review, "main");
  return { ...shared, confirmedAt: confirmed?.confirmedAt };
}

type Reopened = Awaited<ReturnType<typeof confirmedThenReopened>>;

const failedCheckNotices = [
  {
    failure: "a timed out check",
    fail: ({ refresh }: Reopened) =>
      vi
        .spyOn(refresh.trunks, "demand")
        .mockRejectedValue(new GhFailure({ kind: "timed-out" })),
    problem: /^origin did not answer within \d+ seconds$/,
  },
  {
    // Git refuses origin's transfers as GitHub's HTTPS transport refuses a
    // credential.
    failure: "an authentication-refused check",
    fail: ({ repository, review }: Reopened) => {
      const { gate, say } = refusingUploadPack(repository.fixture);
      say(
        "fatal: could not read Username for 'https://github.com': terminal prompts disabled\n",
      );
      git(review, "config", "remote.origin.uploadpack", gate);
    },
    problem: /^fatal: could not read Username for 'https:\/\/github\.com'/,
  },
];

test.each(failedCheckNotices)(
  "after a shared confirmation, $failure keeps it with origin's own notice",
  async ({ fail, problem }) => {
    const reopening = await confirmedThenReopened();
    const { repository, openReview, confirmedAt } = reopening;
    fail(reopening);

    const reopened = await openReview();

    expect(reopened).toMatchObject({
      kind: "published",
      completion: repository.revisions.completion,
      syncFailure: { lastSyncedAt: confirmedAt },
    });
    if (reopened.kind !== "published") throw new Error("No published review");
    expect(reopened.syncFailure?.problem).toMatch(problem);
  },
);

test("a fetch refusal after a successful probe keeps the confirmation with Git's first error", async () => {
  const { repository, review, pack, openReview } = await sharedRefresh(
    ordinaryTrunkModeCompletedHistory(),
    { heldFrom: 3 },
  );
  await openReview();
  const former = await boardConfirmation(review, "main");
  expect(former?.revision).toBe(repository.trunkSha);
  vi.stubEnv("DOUGH_REVISION_CHECK_REUSE_MS", "0");
  await commitDeclaredRevision(repository.integration, {
    files: { "later.txt": "published later\n" },
  });
  git(repository.integration, "push", "--quiet", "origin", "HEAD:main");

  const held = readUntilClosed(pack.heldFifo);
  const reopening = openReview();
  releaseWhenFinished(pack.releaseFifo, [reopening]);
  await expect(held).resolves.toBe("held\n");
  expect(pack.calls()).toBe(4);
  renameSync(repository.origin, `${repository.origin}-away`);
  await signalFifo(pack.releaseFifo, true);

  const reopened = await reopening;
  expect(reopened).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
    syncFailure: { lastSyncedAt: former?.confirmedAt },
  });
  if (reopened.kind !== "published") throw new Error("No published review");
  expect(reopened.syncFailure?.problem).toMatch(
    /^fatal: .+ does not appear to be a git repository$/,
  );
  await expect(boardConfirmation(review, "main")).resolves.toEqual(former);
});

test("after a shared confirmation, an unverified trunk keeps it and names the trunk origin could not verify", async () => {
  const { repository, openReview, confirmedAt } = await confirmedThenReopened();
  git(repository.origin, "branch", "-m", "main", "moved");

  const reopened = await openReview();

  expect(reopened).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
    syncFailure: {
      problem: "origin's main could not be verified",
      lastSyncedAt: confirmedAt,
    },
  });
});

test("after a shared confirmation, a watched story branch that moves during the check keeps it and names that branch", async () => {
  const branch = "claude/next-story";
  // Holds the next check from its probe: the first open's calls pass.
  const shared = await sharedRefresh(completedThenTakenOnBranch(branch), {
    heldFrom: 4,
  });
  const { repository, openReview, board } = shared;
  await openReview();
  const former = await boardConfirmation(shared.review, "main");
  vi.stubEnv("DOUGH_REVISION_CHECK_REUSE_MS", "0");
  git(repository.origin, "branch", branch, "main");
  git(repository.origin, "branch", "racing", "main~1");

  const held = readUntilClosed(shared.pack.heldFifo);
  const racing = board();
  await expect(held).resolves.toBe("held\n");
  const reopening = openReview();
  git(repository.origin, "branch", "-f", branch, "racing");
  await signalFifo(shared.pack.releaseFifo, true);

  expect((await racing).status).toBe(502);
  await expect(reopening).resolves.toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
    syncFailure: {
      problem: `origin's ${branch} could not be verified`,
      lastSyncedAt: former?.confirmedAt,
    },
  });
  await expect(boardConfirmation(shared.review, "main")).resolves.toEqual(
    former,
  );
});
