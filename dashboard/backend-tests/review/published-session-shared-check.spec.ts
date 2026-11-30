// A published session open asks the project's shared origin check
// (../../server/projectRefresh.ts) that the Board also demands, and once that
// check has confirmed a trunk, opens and file reads of its records answer
// from it without a remote request. Opens before any confirmation are in
// ./published-session-review.spec.ts.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { ReviewSyncDeadline } from "../../server/reviewRepository.ts";
import { reviewInput } from "../../server/storyReviewInput.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  aSyncedPublishedSession,
  publishedIdentity,
  readAdmittedFile,
  recordPublished,
} from "../support/publishedSessionCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "./verifiedOriginTrunkCase.ts";

type Synced = Awaited<ReturnType<typeof aSyncedPublishedSession>>;

// A Review open of the published session `published`.
const subjectOf = (published: string) => ({
  subject: { source: "open-dough", identity: publishedIdentity, published },
});

// Origin's trunk publishes another session's record; answers its UUID.
async function publishSession(synced: Synced) {
  const record = makeMe.aSessionRecord
    .closing({ base: synced.base, candidate: synced.candidate })
    .forStory(publishedIdentity)
    .please();
  await recordPublished(synced.writer, record);
  await git(synced.writer, "push", "--quiet", "origin", "main");
  return record.sessionId;
}

// The trunk revision a Board demand on `refresh`'s shared check verified.
async function boardPin(
  refresh: ProjectRefresh,
  synced: Synced,
  signal: AbortSignal,
) {
  const answer = await refresh.trunks.demand(
    synced.source,
    refresh.pinned,
    signal,
    { waitMs: 20_000 },
  );
  expect(answer).toMatchObject({
    kind: "observed",
    value: { trunk: { kind: "verified" } },
  });
  return answer.kind === "observed" && answer.value.trunk.kind === "verified"
    ? answer.value.trunk.revision
    : undefined;
}

// A project whose shared check has confirmed origin's trunk, with the
// session `unsyncedSessionId` recorded there.
async function aConfirmedPublishedSession() {
  const synced = await aSyncedPublishedSession();
  const refresh = new ProjectRefresh();
  const signal = new AbortController().signal;
  const pin = await boardPin(refresh, synced, signal);
  return { synced, refresh, signal, pin };
}

test("Given a Board check held while a session publishes, when that session is opened, then it joins the check and Board and Review agree on the pin", async () => {
  const synced = await aSyncedPublishedSession();
  const pack = heldUploadPack(
    synced.fixture,
    synced.repository,
    synced.origin,
    { heldFrom: 0 },
  );
  const refresh = new ProjectRefresh();
  const signal = new AbortController().signal;
  const held = readUntilClosed(pack.heldFifo);
  const board = boardPin(refresh, synced, signal);
  await expect(held).resolves.toBe("held\n");
  const session = await publishSession(synced);
  const opened = reviewInput(
    subjectOf(session),
    signal,
    refresh,
    ReviewSyncDeadline.forSession(),
  );
  await signalFifo(pack.releaseFifo, true);

  await expect(opened).resolves.toMatchObject({
    published: { revision: await board },
  });
  // One advertisement and one transfer served the Board and the open.
  expect(
    readFileSync(pack.log, "utf8")
      .split("\n")
      .filter((line) => line === "call"),
  ).toHaveLength(2);
});

test("Given a session recorded at the confirmed trunk, when it is opened and its file read, then both answer at that trunk without a remote request", async () => {
  const { synced, refresh, signal, pin } = await aConfirmedPublishedSession();
  const recording = stubRemoteRequestRecording(synced.fixture);

  await expect(
    reviewInput(subjectOf(synced.unsyncedSessionId), signal, refresh),
  ).resolves.toMatchObject({ published: { revision: pin } });
  await expect(
    readAdmittedFile(synced.unsyncedSessionId, synced, "notes.md"),
  ).resolves.toMatchObject({
    kind: "diff",
    printed: expect.stringContaining("+edited") as unknown,
  });
  expect(recording.requests()).toEqual([]);
});

test("Given a session published after the confirmed trunk, when a file of it is read, then it is refused without a remote request", async () => {
  const { synced } = await aConfirmedPublishedSession();
  const beyond = await publishSession(synced);
  const recording = stubRemoteRequestRecording(synced.fixture);

  await expect(
    readAdmittedFile(beyond, synced, "notes.md"),
  ).rejects.toMatchObject({
    status: 404,
    message: "This project published no such session.",
  });
  expect(recording.requests()).toEqual([]);
});
