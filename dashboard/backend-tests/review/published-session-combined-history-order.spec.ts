// A story's sessions reviewed together apply their ranges in Git ancestry
// order, whatever order they closed in: from the earliest range's base, each
// later range restated onto the tree so far, leaving out work between them.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { daysAgo } from "../../test-support/machineLaunchRecords.ts";
import {
  changedPaths,
  combinedReview,
} from "../support/combinedSessionsCase.ts";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";
import {
  publishedAt,
  publishedIdentity,
  readFile,
  recordPublished,
} from "../support/publishedSessionCase.ts";

// Two sessions of the story whose ranges are published on one trunk: a
// branch session merged into trunk, then a trunk session after the merge,
// with another writer's `t.txt` on trunk before the merge. The trunk session
// closes first.
async function aMergedBranchAndALaterTrunkSession() {
  const { checkout } = await aDoneCaptureCase()
    .withHistory((history) =>
      history
        .withRevision("start", { files: { "start.txt": "start\n" } })
        .withRevision("side", {
          parents: ["start"],
          files: { "side.txt": "side\n" },
        })
        .withRevision("trunk", {
          parents: ["start"],
          files: { "t.txt": "trunk\n" },
        })
        .withRevision("merge", {
          parents: ["trunk", "side"],
          files: { "side.txt": "side\n" },
        })
        .withRevision("later", { files: { "later.txt": "later\n" } }),
    )
    .please();
  const { integration: repository, revisions } = checkout;
  const { start, side, merge } = revisions;
  const laterRange = { base: merge, candidate: revisions.later };
  const branch = makeMe.aSessionRecord
    .closing({ base: start, candidate: side })
    .forStory(publishedIdentity)
    .closedAt(daysAgo(1))
    .please();
  const later = makeMe.aSessionRecord
    .closing(laterRange)
    .forStory(publishedIdentity)
    .closedAt(daysAgo(2))
    .please();
  await recordPublished(repository, branch);
  const revision = await recordPublished(repository, later);
  return {
    ...publishedAt(repository, revision, later.sessionId, laterRange),
    start,
    together: [branch.sessionId],
  };
}

// A story whose session A records ranges A1 adding `a.txt` and A3 editing
// `b.txt`, around session B's range B2 adding `b.txt`, with an unchosen
// `x.txt` revision between B2 and A3. A closes first.
async function interleavedSessions() {
  const { checkout } = await aDoneCaptureCase()
    .withHistory((history) =>
      history
        .withRevision("start", { files: { "start.txt": "start\n" } })
        .withRevision("A1", { files: { "a.txt": "a\n" } })
        .withRevision("B2", { files: { "b.txt": "b from B\n" } })
        .withRevision("skipped", { files: { "x.txt": "skipped\n" } })
        .withRevision("A3", { files: { "b.txt": "b by A\n" } }),
    )
    .please();
  const { integration: repository, revisions } = checkout;
  const start = revisions.start;
  const a1 = { base: start, candidate: revisions.A1 };
  const b2 = { base: revisions.A1, candidate: revisions.B2 };
  const a3 = { base: revisions.skipped, candidate: revisions.A3 };
  const a = makeMe.aSessionRecord
    .closing(a1)
    .andClosing(a3)
    .forStory(publishedIdentity)
    .closedAt(daysAgo(2))
    .please();
  const b = makeMe.aSessionRecord
    .closing(b2)
    .forStory(publishedIdentity)
    .closedAt(daysAgo(1))
    .please();
  await recordPublished(repository, a);
  const revision = await recordPublished(repository, b);
  return {
    ...publishedAt(repository, revision, b.sessionId, b2),
    start,
    together: [a.sessionId],
  };
}

test("Given a merged branch session that closed after a later trunk session, when both are reviewed together, then the comparison starts at the branch's base and shows both sessions' files without other trunk work", async () => {
  const sessions = await aMergedBranchAndALaterTrunkSession();

  const { review, printed } = await combinedReview(sessions, "side.txt");

  expect(review).toMatchObject({
    kind: "published-session",
    baseline: sessions.start,
  });
  expect(review).toHaveProperty("files", changedPaths("later.txt", "side.txt"));
  expect(printed).toContain("+side");
});

test("Given a merged branch session and a later trunk session reviewed together, when a file is read on the trunk session's own pair, then it is refused", async () => {
  const sessions = await aMergedBranchAndALaterTrunkSession();

  const own = readFile(sessions, {
    together: sessions.together,
    path: "later.txt",
  });

  await expect(own).rejects.toMatchObject({ status: 409 });
});

test("Given ranges A1, B2 and A3 where A3 edits B2's file, when both sessions are reviewed together, then the ranges apply in history order to A3's contents without the skipped work", async () => {
  const sessions = await interleavedSessions();

  const { review, printed } = await combinedReview(sessions, "b.txt");

  expect(review).toMatchObject({
    kind: "published-session",
    baseline: sessions.start,
  });
  expect(review).toHaveProperty("files", changedPaths("a.txt", "b.txt"));
  expect(printed).toContain("+b by A");
  expect(printed).not.toContain("b from B");
});
