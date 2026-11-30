// A story's execution and fix sessions reviewed together answer their net
// comparison: from the first range's base to the combined tree, holding the
// fix's version of a twice-changed line once and none of the work between
// the chosen ranges. A file read is admitted only on that combination.
import { expect, test } from "vitest";
import { commitDeclaredRevision } from "../../../Distribution/tests/support/repository-revision-commit.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { aDoneCaptureCase } from "../support/doneCaptureCaseBuilder.ts";
import {
  publishedAt,
  publishedIdentity,
  read,
  readFile,
  recordPublished,
  type Pair,
} from "../support/publishedSessionCase.ts";

const lines = (second: string) => `A\n${second}\nC\n`;

// A trunk where an execution session edits line 2 of `f.txt` and a later fix
// session edits it again. The execution records a second range after another
// writer's revision when `executionRangesApart`; another writer's revision
// sits between execution and fix when `fixAfterOtherWork`. With
// `fixOnSkippedFollowUp`, an unchosen follow-up adds line 4 after the
// execution and the fix edits only that line.
async function anExecutionAndItsFix({
  executionRangesApart = false,
  fixAfterOtherWork = false,
  fixOnSkippedFollowUp = false,
} = {}) {
  const { checkout } = await aDoneCaptureCase().please();
  const repository = checkout.integration;
  const committed = (file: string, text: string) =>
    commitDeclaredRevision(repository, { files: { [file]: text } });
  const start = await committed("f.txt", lines("B"));
  let base = start;
  const executionRanges: Pair[] = [];
  if (executionRangesApart) {
    executionRanges.push({
      base,
      candidate: await committed("notes.md", "notes\n"),
    });
    base = await committed("other.md", "other\n");
  }
  const edited = await committed("f.txt", lines("B-exec"));
  executionRanges.push({ base, candidate: edited });
  const fixBase = fixOnSkippedFollowUp
    ? await committed("f.txt", `${lines("B-exec")}D\n`)
    : fixAfterOtherWork
      ? await committed("t.txt", "trunk\n")
      : edited;
  const fixRange = {
    base: fixBase,
    candidate: await committed(
      "f.txt",
      fixOnSkippedFollowUp ? `${lines("B-exec")}D-fixed\n` : lines("B-fixed"),
    ),
  };
  const [firstRange, ...laterRanges] = executionRanges as [Pair, ...Pair[]];
  const execution = laterRanges
    .reduce(
      (record, range) => record.andClosing(range),
      makeMe.aSessionRecord.closing(firstRange),
    )
    .forStory(publishedIdentity)
    .closedAt("2026-11-01T00:00:00.000Z")
    .please();
  const fix = makeMe.aSessionRecord
    .closing(fixRange)
    .forStory(publishedIdentity)
    .closedAt("2026-11-02T00:00:00.000Z")
    .please();
  await recordPublished(repository, execution);
  const revision = await recordPublished(repository, fix);
  return {
    ...publishedAt(repository, revision, fix.sessionId, fixRange),
    start,
    together: [execution.sessionId],
  };
}

type Sessions = Awaited<ReturnType<typeof anExecutionAndItsFix>>;

// The combined review of the fix chosen with the execution, and its printed
// diff of `f.txt`.
async function combined(sessions: Sessions) {
  const { together } = sessions;
  const review = await read(sessions, { together });
  const { baseline, tree } = review as { baseline: string; tree: string };
  const diff = await readFile(sessions, {
    together,
    baseline,
    tree,
    path: "f.txt",
  });
  return { review, printed: (diff as { printed: string }).printed };
}

const paths = (...names: string[]) =>
  names.map((path) => expect.objectContaining({ path }) as unknown);

test("Given an execution and its adjacent fix, when both are reviewed together, then the corrected line shows once in one comparison from the execution's base", async () => {
  const sessions = await anExecutionAndItsFix();

  const { review, printed } = await combined(sessions);

  expect(review).toMatchObject({
    kind: "published-session",
    baseline: sessions.start,
  });
  expect(review).toHaveProperty("files", paths("f.txt"));
  expect(printed).toContain("+B-fixed");
  expect(printed).not.toContain("B-exec");
});

test("Given another writer's revision between an execution and its fix, when both are reviewed together, then that revision's work is left out", async () => {
  const sessions = await anExecutionAndItsFix({ fixAfterOtherWork: true });

  const { review, printed } = await combined(sessions);

  expect(review).toHaveProperty("files", paths("f.txt"));
  expect(printed).toContain("+B-fixed");
  expect(printed).not.toContain("B-exec");
});

test("Given an execution of two ranges apart and its fix, when both are reviewed together, then both ranges' work and the fix show without the work between them", async () => {
  const sessions = await anExecutionAndItsFix({ executionRangesApart: true });

  const { review, printed } = await combined(sessions);

  expect(review).toHaveProperty("files", paths("f.txt", "notes.md"));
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

test("Given a fix that edits only a skipped follow-up's line, when execution and fix are reviewed together, then the review names the fix as needing left-out work and offers each session", async () => {
  const sessions = await anExecutionAndItsFix({ fixOnSkippedFollowUp: true });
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
