// A Done Review open and a Board open at the mounted authenticated read
// boundary share one project refresh (../../server/projectRefresh.ts): the
// Review joins the Board's held trunk check, so origin sees one advertisement
// and one fetch, and Review reads completion and files from the confirmed
// revision. Once confirmed, an open with origin gone keeps that comparison
// with its notice and ignores the mutable legacy tracking ref.
import { readFileSync, renameSync } from "node:fs";
import { beforeAll, expect, onTestFinished, test, vi } from "vitest";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  lastSync,
  syncedReviewRepository,
} from "../../server/reviewRepository.ts";
import { storyReview } from "../../server/storyReview.ts";
import { requirePublishedCompletion } from "../../server/storyReviewPublishedAdmission.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import {
  pull,
  push,
} from "../../test-support/support/storyReviewTrunkCommits.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { configuredFixtureProject } from "../support/fixtureProject.ts";
import { recordPublished } from "../support/publishedSessionCase.ts";
import { demandsJoined, git } from "./verifiedOriginTrunkCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";
import { shortSyncDeadline, timedOutSync } from "../support/hangingOrigin.ts";
import { sharedRefresh, subject } from "./sharedBoardRefreshCase.ts";

beforeAll(() => prepareRepository(ordinaryTrunkModeCompletedHistory()));

test("a Done Review open joins the Board's held trunk check and reads its confirmed revision", async () => {
  const { repository, pack, refresh, openReview, board } = await sharedRefresh(
    ordinaryTrunkModeCompletedHistory(),
  );
  const held = readUntilClosed(pack.heldFifo);
  const joined = demandsJoined(refresh, 2);
  const boardOpen = board();
  await expect(held).resolves.toBe("held\n");
  const reviewOpen = openReview();
  releaseWhenFinished(pack.releaseFifo, [boardOpen, reviewOpen]);
  await joined;
  await signalFifo(pack.releaseFifo, true);

  const [boardAnswer, reviewed] = await Promise.all([boardOpen, reviewOpen]);
  expect(boardAnswer.status).toBe(200);
  expect(JSON.parse(boardAnswer.body)).toMatchObject({
    revision: repository.trunkSha,
  });
  expect(reviewed).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
  });
  expect(reviewed).not.toHaveProperty("syncFailure");
  expect(readFileSync(pack.log, "utf8")).toBe("call\ncall\nheld\n");
  if (reviewed.kind !== "published") throw new Error("No published review");
  expect(reviewed.files.length).toBeGreaterThan(0);
});

test("after a shared confirmation, an offline reopen keeps the confirmed comparison and ignores the legacy tracking ref", async () => {
  const { repository, review, pack, openReview } = await sharedRefresh(
    ordinaryTrunkModeCompletedHistory(),
  );
  const held = readUntilClosed(pack.heldFifo);
  const opening = openReview();
  releaseWhenFinished(pack.releaseFifo, [opening]);
  await expect(held).resolves.toBe("held\n");
  await signalFifo(pack.releaseFifo, true);
  const first = await opening;
  expect(first).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
  });
  // A mutable legacy tracking ref behind the completion confers nothing.
  git(
    review,
    "update-ref",
    "refs/remotes/origin/main",
    `${repository.revisions.completion}~1`,
  );
  // The reopen asks origin again rather than reusing the first check.
  vi.stubEnv("DOUGH_REVISION_CHECK_REUSE_MS", "0");
  renameSync(repository.origin, `${repository.origin}-moved`);
  onTestFinished(() => {
    renameSync(`${repository.origin}-moved`, repository.origin);
  });

  const confirmed = await boardConfirmation(review, "main");
  expect(confirmed?.revision).toBe(repository.trunkSha);
  const reopened = await openReview();
  expect(reopened).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
    syncFailure: { lastSyncedAt: confirmed?.confirmedAt },
  });
  const named = await requirePublishedCompletion(
    knownSource(subject.source),
    subject.identity,
    repository.revisions.completion,
  );
  expect(named.files).toEqual(
    first.kind === "published" ? first.files : undefined,
  );
});

// A Review repository synced only by the earlier Review sync, with no shared
// confirmation recorded, and origin taken away.
async function legacyOffline({ synced }: { synced: boolean }) {
  const { repository, home } = await configuredFixtureProject(
    ordinaryTrunkModeCompletedHistory(),
  );
  const signal = new AbortController().signal;
  if (synced) await syncedReviewRepository(knownSource(subject.source), signal);
  renameSync(repository.origin, `${repository.origin}-moved`);
  onTestFinished(() => {
    renameSync(`${repository.origin}-moved`, repository.origin);
  });
  const review = homeReviewRepository(home);
  const open = () =>
    storyReview({ read: { subject, completed: true } }, signal, {
      refresh: new ProjectRefresh(),
    });
  return { repository, review, open };
}

test("before any shared confirmation, an offline Done reopen keeps its legacy sync's comparison with a notice", async () => {
  const { repository, review, open } = await legacyOffline({ synced: true });
  const { lastSyncedAt } = await lastSync(review);
  expect(await boardConfirmation(review, "main")).toBeUndefined();

  const reopened = await open();

  expect(reopened).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
    syncFailure: { lastSyncedAt },
  });
});

test("a Done open lists a landing recorded after the last legacy sync at its confirmed trunk", async () => {
  const { repository, home } = await configuredFixtureProject(
    ordinaryTrunkModeCompletedHistory(),
  );
  const source = knownSource(subject.source);
  const signal = new AbortController().signal;
  await syncedReviewRepository(source, signal);
  const { completion, interleaving } = repository.revisions;
  const record = makeMe.aSessionRecord
    .forExecutionOf(subject.identity)
    .closing({ base: interleaving, candidate: completion })
    .please();
  pull(repository.integration);
  await recordPublished(repository.integration, record);
  push(repository.integration);
  expect(
    git(homeReviewRepository(home), "rev-parse", "refs/remotes/origin/main"),
  ).toBe(repository.trunkSha);

  const opened = await storyReview(
    { read: { subject, completed: true } },
    signal,
    { refresh: new ProjectRefresh() },
  );

  expect(opened.runs?.map(({ key }) => key)).toEqual([record.sessionId]);
});

test("a never synced Done review opened offline explains that it could not sync", async () => {
  const { open } = await legacyOffline({ synced: false });

  const review = await open();

  expect(review.kind).toBe("unavailable");
  if (review.kind !== "unavailable") throw new Error("Shown");
  expect(review.explanation).toMatch(/^The review could not sync from origin/);
});

// Long enough that the open's check reaches origin before its deadline.
const heldMs = 2_000;

// A project whose origin holds every upload-pack, synced earlier by the
// Review sync or never, with no shared confirmation recorded.
async function heldOffline({ synced }: { synced: boolean }) {
  const { repository, home } = await configuredFixtureProject(
    ordinaryTrunkModeCompletedHistory(),
  );
  const signal = new AbortController().signal;
  if (synced) await syncedReviewRepository(knownSource(subject.source), signal);
  const review = homeReviewRepository(home);
  const pack = heldUploadPack(repository.fixture, review, repository.origin, {
    heldFrom: 0,
  });
  const refresh = new ProjectRefresh();
  const opened = storyReview({ read: { subject, completed: true } }, signal, {
    refresh,
    syncDeadline: shortSyncDeadline(heldMs),
  });
  releaseWhenFinished(pack.releaseFifo, [opened]);
  onTestFinished(() => refresh.close());
  return { repository, review, pack, opened };
}

test("before any confirmation, a Done open whose check times out answers the last Review sync locally after one origin call", async () => {
  const { repository, review, pack, opened } = await heldOffline({
    synced: true,
  });
  const { lastSyncedAt } = await lastSync(review);

  expect(await opened).toMatchObject({
    kind: "published",
    completion: repository.revisions.completion,
    syncFailure: { lastSyncedAt, problem: timedOutSync(heldMs) },
  });
  expect(pack.calls()).toBe(1);
});

test("a stalled cold Done open reports the timed-out check after one origin call", async () => {
  const { pack, opened } = await heldOffline({ synced: false });

  const review = await opened;

  expect(review.kind).toBe("unavailable");
  if (review.kind !== "unavailable") throw new Error("Shown");
  expect(review.explanation).toContain(timedOutSync(heldMs));
  expect(pack.calls()).toBe(1);
});
