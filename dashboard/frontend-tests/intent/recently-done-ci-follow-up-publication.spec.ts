import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { CiFollowUpReadSource } from "../../src/ciFollowUpReadSource.ts";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { holdPublishedSnapshot } from "../navigation/board-frame-observation-supply.ts";
import { boardWork } from "../navigation/board-work.ts";
import { doneCard } from "../sessions/recently-done-column-page.ts";
import { pollWithFakeTimers } from "../sessions/recently-done-review-cue-mount-page.ts";

async function mountPublicationBoard() {
  const revision = "b5".repeat(20);
  const existing = makeMe.aDoneRecord
    .completed({
      identity: "SEED-512#earlier-done",
      title: "An earlier completed story",
      completedAt: minutesAgo(15),
    })
    .please();
  const before = boardWork([], {
    done: makeMe.aDoneCatalog.holding([existing]).please().done,
  });
  const story = makeMe.aDoneRecord
    .completed({
      identity: "SEED-514#published-done",
      title: "Publish a story with a retained follow-up",
      completedAt: minutesAgo(3),
    })
    .please();
  const catalog = makeMe.aDoneCatalog.holding([existing, story]).please();
  const after = boardWork([], { revision, done: catalog.done });
  const card = makeMe.aCiFollowUpCard
    .with({
      identity: story.identity,
      revision,
      originalMs: 105_000,
      averageMs: 100_000,
      kind: "slow",
      explanation: "Possible CI slowdown",
    })
    .please();
  const previousFollowUp = makeMe.aCiFollowUpCard
    .with({
      identity: existing.identity,
      revision: before.revision,
      originalMs: 105_000,
      averageMs: 100_000,
      kind: "progress",
      explanation: "CI rerun in progress",
    })
    .please();
  const opening = { cards: [], publishedRevision: before.revision };
  const earlier = {
    cards: [previousFollowUp],
    publishedRevision: before.revision,
  };
  const retained = {
    cards: [previousFollowUp, card],
    publishedRevision: revision,
  };
  const readCards = vi
    .fn<CiFollowUpReadSource["readCards"]>()
    .mockResolvedValue(opening);
  const board = await mountBoardFrame(
    before,
    { width: 1280, height: 800 },
    "stories",
    {},
    {
      done: catalog.doneReads,
      ciFollowUp: { ...pageReadsSupplying({}).ciFollowUp, readCards },
    },
  );
  const done = doneCard(story.title);
  await expect.poll(board.subscriptionCount).toBe(1);
  const stream = board.ciFollowUpStream();
  if (stream === undefined)
    throw new Error("The stream did not ask for CI follow-up cards.");
  stream.changed(opening);
  readCards.mockClear().mockResolvedValue(retained);

  const publication = holdPublishedSnapshot(after);
  board.queueSnapshot(publication.snapshot);
  board.revisionChanged(revision);
  await expect.poll(() => board.snapshotAsks.at(-1)?.revision).toBe(revision);
  return {
    before,
    revision,
    card,
    done,
    earlier,
    readCards,
    board,
    stream,
    publication,
  };
}

test("a new published revision brings its Done story's follow-up with one read on the held stream", async () => {
  pollWithFakeTimers();
  const {
    before,
    revision,
    card,
    done,
    readCards,
    board,
    stream,
    publication,
  } = await mountPublicationBoard();
  await expect.element(done).not.toBeInTheDocument();
  expect(readCards).not.toHaveBeenCalled();

  publication.release();
  await expect.element(done.getByText(card.explanation)).toBeVisible();

  for (let interval = 0; interval < 4; interval += 1) {
    board.revisionChanged(revision);
    await vi.advanceTimersByTimeAsync(checkIntervalMs);
  }
  expect(readCards.mock.calls.map(([project]) => project)).toEqual([
    before.source.id,
  ]);
  expect(board.subscriptionCount()).toBe(1);
  expect(board.ciFollowUpStream()).toBe(stream);
});

test("a delayed frame from the replaced publication cannot erase the new Done story's follow-up", async () => {
  pollWithFakeTimers();
  const { revision, card, done, earlier, board, stream, publication } =
    await mountPublicationBoard();
  publication.release();
  await expect.element(done.getByText(card.explanation)).toBeVisible();

  stream.changed(earlier);
  board.revisionChanged(revision);
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.element(done.getByText(card.explanation)).toBeVisible();

  const current = makeMe.aCiFollowUpCard
    .with({
      ...card,
      kind: "recovered",
      explanation: "Repeat recovered",
    })
    .please();
  const settled = {
    cards: [...earlier.cards, current],
    publishedRevision: revision,
  };
  stream.changed(settled);
  await expect.element(done.getByText(current.explanation)).toBeVisible();
});
