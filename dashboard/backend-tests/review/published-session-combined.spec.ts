// A story's execution and fix sessions reviewed together answer their net
// comparison: from the earliest range's base to the combined tree, holding
// the fix's version of a twice-changed line once and none of the work between
// the chosen ranges, whatever order they closed in. A file read is admitted
// only on that combination.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { storyReviewSchema } from "../../src/storyReviewContract.ts";
import { daysAgo } from "../../test-support/machineLaunchRecords.ts";
import {
  changedPaths,
  combinedReview,
} from "../support/combinedSessionsCase.ts";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";
import {
  publishedAt,
  publishedIdentity,
  read,
  readFile,
  recordPublished,
} from "../support/publishedSessionCase.ts";

const lines = (second: string) => `A\n${second}\nC\n`;

// A trunk where an execution session edits line 2 of `f.txt` and a later fix
// session edits it again. The execution records a second range after another
// writer's revision when `executionRangesApart`; another writer's revision
// sits between execution and fix when `fixAfterOtherWork`. With
// `fixOnSkippedFollowUp`, an unchosen follow-up adds line 4 after the
// execution and the fix edits only that line. With `fixClosesFirst`, the fix
// closes before the execution.
async function anExecutionAndItsFix({
  executionRangesApart = false,
  fixAfterOtherWork = false,
  fixOnSkippedFollowUp = false,
  fixClosesFirst = false,
} = {}) {
  const { checkout } = await aDoneCaptureCase()
    .withHistory((history) => {
      const start = history.withRevision("start", {
        files: { "f.txt": lines("B") },
      });
      const executionBase = executionRangesApart
        ? start
            .withRevision("execution notes", {
              files: { "notes.md": "notes\n" },
            })
            .withRevision("between execution ranges", {
              files: { "other.md": "other\n" },
            })
        : start;
      const execution = executionBase.withRevision("execution edit", {
        files: { "f.txt": lines("B-exec") },
      });
      const fixBase = fixOnSkippedFollowUp
        ? execution.withRevision("skipped follow-up", {
            files: { "f.txt": `${lines("B-exec")}D\n` },
          })
        : fixAfterOtherWork
          ? execution.withRevision("unrelated trunk edit", {
              files: { "t.txt": "trunk\n" },
            })
          : execution;
      return fixBase.withRevision("fix", {
        files: {
          "f.txt": fixOnSkippedFollowUp
            ? `${lines("B-exec")}D-fixed\n`
            : lines("B-fixed"),
        },
      });
    })
    .please();
  const { integration: repository, revisions } = checkout;
  const start = revisions.start;
  const executionEdit = {
    base: executionRangesApart ? revisions["between execution ranges"] : start,
    candidate: revisions["execution edit"],
  };
  const executionClosing = executionRangesApart
    ? makeMe.aSessionRecord
        .closing({ base: start, candidate: revisions["execution notes"] })
        .andClosing(executionEdit)
    : makeMe.aSessionRecord.closing(executionEdit);
  const fixRange = {
    base: fixOnSkippedFollowUp
      ? revisions["skipped follow-up"]
      : fixAfterOtherWork
        ? revisions["unrelated trunk edit"]
        : revisions["execution edit"],
    candidate: revisions.fix,
  };
  const execution = executionClosing
    .forStory(publishedIdentity)
    .closedAt(daysAgo(fixClosesFirst ? 1 : 2))
    .please();
  const fix = makeMe.aSessionRecord
    .closing(fixRange)
    .forStory(publishedIdentity)
    .closedAt(daysAgo(fixClosesFirst ? 2 : 1))
    .please();
  await recordPublished(repository, execution);
  const revision = await recordPublished(repository, fix);
  return {
    ...publishedAt(repository, revision, fix.sessionId, fixRange),
    start,
    together: [execution.sessionId],
  };
}

test("Given an execution and its adjacent fix, when both are reviewed together, then the corrected line shows once in one comparison from the execution's base", async () => {
  const sessions = await anExecutionAndItsFix();

  const { review, printed } = await combinedReview(sessions, "f.txt");

  expect(review).toMatchObject({
    kind: "published-session",
    baseline: sessions.start,
  });
  expect(review).toHaveProperty("files", changedPaths("f.txt"));
  expect(printed).toContain("+B-fixed");
  expect(printed).not.toContain("B-exec");
});

test("Given another writer's revision between an execution and its fix, when both are reviewed together, then that revision's work is left out", async () => {
  const sessions = await anExecutionAndItsFix({ fixAfterOtherWork: true });

  const { review, printed } = await combinedReview(sessions, "f.txt");

  expect(review).toHaveProperty("files", changedPaths("f.txt"));
  expect(printed).toContain("+B-fixed");
  expect(printed).not.toContain("B-exec");
});

test("Given an execution of two ranges apart and its fix, when both are reviewed together, then both ranges' work and the fix show without the work between them", async () => {
  const sessions = await anExecutionAndItsFix({ executionRangesApart: true });

  const { review, printed } = await combinedReview(sessions, "f.txt");

  expect(review).toHaveProperty("files", changedPaths("f.txt", "notes.md"));
  expect(printed).toContain("+B-fixed");
});

test("Given an execution and its fix reviewed together, when a file of the fix's own pair is read with both chosen, then it is refused", async () => {
  const sessions = await anExecutionAndItsFix({ fixAfterOtherWork: true });

  const own = readFile(sessions, {
    together: sessions.together,
    path: "f.txt",
  });

  await expect(own).rejects.toMatchObject({ status: 409 });
});

test("Given a fix that edits only a skipped follow-up's line and closed first, when execution and fix are reviewed together, then the review names the fix as needing left-out work and offers each session in history order", async () => {
  const sessions = await anExecutionAndItsFix({
    fixOnSkippedFollowUp: true,
    fixClosesFirst: true,
  });
  const [execution] = sessions.together as [string];

  const review = await read(sessions, { together: [execution] });

  expect(review).toMatchObject({
    kind: "landing-unavailable",
    inseparable: {
      session: sessions.sessionId,
      sessions: [execution, sessions.sessionId],
    },
  });
});

test("Given a chosen session whose candidate the Review repository lacks, when it is reviewed together with another, then the review explains the chosen sessions' commits are unavailable", async () => {
  const { checkout } = await aDoneCaptureCase()
    .withHistory((history) =>
      history
        .withRevision("start", { files: { "f.txt": lines("B") } })
        .withRevision("fix", { files: { "f.txt": lines("B-fixed") } }),
    )
    .please();
  const { integration: repository, revisions } = checkout;
  const base = revisions.start;
  const absent = "0123456789abcdef0123456789abcdef01234567";
  const unreadable = makeMe.aSessionRecord
    .closing({ base, candidate: absent })
    .forStory(publishedIdentity)
    .please();
  const range = { base, candidate: revisions.fix };
  const fix = makeMe.aSessionRecord
    .closing(range)
    .forStory(publishedIdentity)
    .please();
  await recordPublished(repository, unreadable);
  const revision = await recordPublished(repository, fix);

  const review = await read(
    publishedAt(repository, revision, fix.sessionId, range),
    { together: [unreadable.sessionId] },
  );

  expect(storyReviewSchema.parse(review)).toMatchObject({
    kind: "landing-unavailable",
    explanation:
      "The chosen sessions' published commits are not in this project's Review repository.",
  });
});
