// A launch admits a published session's follow-up file, and reads its
// selected published sessions, after asking the shared check afresh. A check
// that ends at its bound leaves the last confirmation, read with its own
// budget; a check that answers without the record refuses it. Start-route
// admission: agent-launch-follow-up-file-admission.spec.ts.
import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { backlogPath } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { admitFollowUpFile } from "../../server/followUpFileAdmission.ts";
import { followUpStorySessions } from "../../server/followUpStory.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { ReviewSyncDeadline } from "../../server/reviewRepository.ts";
import { confirmedTrunkRead } from "../../server/storyReviewConfirmedTrunk.ts";
import {
  reviewOriginHangs,
  shortSyncDeadline,
} from "../support/hangingOrigin.ts";
import {
  aSyncedPublishedSession,
  publishedIdentity,
} from "../support/publishedSessionCase.ts";

const boundMs = 500;

// Every admission read shares the check's short bound, as the 30-second
// bounds do in production.
vi.mock(
  import("../../server/storyReviewAdmissionBound.ts"),
  async (original) => ({
    ...(await original()),
    admissionBound: (request?: AbortSignal) => {
      const deadline = AbortSignal.timeout(boundMs);
      return request === undefined
        ? deadline
        : AbortSignal.any([request, deadline]);
    },
  }),
);

type Synced = Awaited<ReturnType<typeof aSyncedPublishedSession>>;

const admitted = (synced: Synced, syncDeadline: ReviewSyncDeadline) =>
  admitFollowUpFile(
    synced.source,
    publishedIdentity,
    {
      published: synced.sessionId,
      baseline: synced.base,
      tree: synced.candidate,
      path: "notes.md",
    },
    confirmedTrunkRead(new ProjectRefresh(), syncDeadline, { fresh: true }),
  );

test("a session file whose fresh check ends at its bound admits at the last confirmation", async () => {
  const synced = await aSyncedPublishedSession();
  await reviewOriginHangs(synced.repository);

  await expect(
    admitted(synced, shortSyncDeadline(boundMs)),
  ).resolves.toBeUndefined();
});

test("a session file whose record origin no longer publishes is refused when the check answers", async () => {
  const synced = await aSyncedPublishedSession();
  const { writer } = synced;
  await git(
    writer,
    "rm",
    "--quiet",
    sessionRecordPathBeside(backlogPath, synced.sessionId),
  );
  await git(writer, "commit", "--quiet", "-m", "Withdraw the record");
  await git(writer, "push", "--quiet", "origin", "main");

  await expect(
    admitted(synced, ReviewSyncDeadline.forSession()),
  ).rejects.toMatchObject({
    status: 404,
    message: "This project published no such session.",
  });
});

test("a selected session at the last confirmation is still read after the fresh check ends at its bound", async () => {
  const synced = await aSyncedPublishedSession();
  await reviewOriginHangs(synced.repository);
  vi.spyOn(ReviewSyncDeadline, "forSession").mockReturnValue(
    shortSyncDeadline(boundMs),
  );
  // Absent sessions hold every read slot until the check ends at its bound.
  const absent = Array.from({ length: 4 }, () => ({ published: randomUUID() }));

  const sessions = await followUpStorySessions(
    synced.source,
    publishedIdentity,
    [...absent, { published: synced.sessionId }],
    new ProjectRefresh(),
  );

  expect(sessions.map(({ choice }) => choice)).toEqual([
    { published: synced.sessionId },
  ]);
});
