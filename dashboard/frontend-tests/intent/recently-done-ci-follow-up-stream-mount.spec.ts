import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import type { CiFollowUpAnswer } from "../../src/ciFollowUp.ts";
import {
  ciFollowUpCardsUnreadable,
  type CiFollowUpReadSource,
} from "../../src/ciFollowUpReadSource.ts";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";
import {
  holdRevisionChecks,
  occupyRevisionStreamSlots,
} from "../navigation/revision-check-delivery.ts";
import {
  doneCard,
  recentlyDone,
} from "../sessions/recently-done-column-page.ts";
import { pollWithFakeTimers } from "../sessions/recently-done-review-cue-mount-page.ts";

async function mountFollowUpBoard({
  withSlot = true,
  firstRead,
}: {
  readonly withSlot?: boolean;
  readonly firstRead?: Promise<CiFollowUpAnswer>;
} = {}) {
  if (!withSlot) await occupyRevisionStreamSlots();
  const story = makeMe.aDoneRecord
    .completed({
      identity: "SEED-513#stream-cards",
      title: "Show the settled repeat",
      completedAt: minutesAgo(3),
    })
    .please();
  const catalog = makeMe.aDoneCatalog.holding([story]).please();
  const work = boardWork([], { done: catalog.done });
  const saved = {
    identity: story.identity,
    revision: work.revision,
    originalMs: 105_000,
    averageMs: 100_000,
    reviewable: true,
  };
  const progress = {
    cards: [
      makeMe.aCiFollowUpCard
        .with({
          ...saved,
          kind: "progress",
          explanation: "CI rerun in progress",
        })
        .please(),
    ],
  };
  const slow = {
    cards: [
      makeMe.aCiFollowUpCard
        .with({
          ...saved,
          kind: "slow",
          explanation: "Possible CI slowdown",
          repeatMs: 106_000,
        })
        .please(),
    ],
  };
  const readCards = vi
    .fn<CiFollowUpReadSource["readCards"]>()
    .mockResolvedValue(progress);
  if (firstRead !== undefined) readCards.mockReturnValueOnce(firstRead);
  const checks = holdRevisionChecks({ changed: false, heads: new Map() });
  const board = await mountBoardFrame(
    work,
    { width: 1280, height: 800 },
    "stories",
    {},
    {
      done: catalog.doneReads,
      ciFollowUp: { ...pageReadsSupplying({}).ciFollowUp, readCards },
      ...(withSlot ? {} : { revisionCheck: checks.revisionCheck }),
    },
  );
  const stream = () => {
    const opened = board.ciFollowUpStream();
    if (opened === undefined)
      throw new Error(
        "The revision stream did not ask for CI follow-up cards.",
      );
    return opened;
  };
  const card = doneCard(story.title);
  return {
    board,
    progress,
    slow,
    readCards,
    stream,
    running: card.getByText("CI rerun in progress"),
    settled: card.getByText("Possible CI slowdown"),
    unreadable: recentlyDone().getByText(ciFollowUpCardsUnreadable),
  };
}

test("a quiet minute on one open revision stream needs no recurring CI follow-up reads", async () => {
  pollWithFakeTimers();
  const { board, progress, readCards, running, stream } =
    await mountFollowUpBoard();
  await expect.element(running).toBeVisible();
  await expect.poll(board.subscriptionCount).toBe(1);
  const opened = stream();
  opened.changed(progress);
  readCards.mockClear();

  for (let interval = 0; interval < 4; interval += 1) {
    board.revisionUnchanged();
    await vi.advanceTimersByTimeAsync(checkIntervalMs);
    expect(board.subscriptionCount()).toBe(1);
    expect(stream()).toBe(opened);
  }

  expect(readCards).not.toHaveBeenCalled();
  await expect.element(running).toBeVisible();
});

test("a page without a revision stream slot polls cards, retains its answer when a read fails, and clears the gap on an accepted answer, even an empty one", async () => {
  pollWithFakeTimers();
  const { board, slow, readCards, running, settled, unreadable } =
    await mountFollowUpBoard({ withSlot: false });
  await expect.element(running).toBeVisible();
  expect(board.subscriptionCount()).toBe(0);
  readCards.mockClear();
  readCards
    .mockRejectedValueOnce(new Error("Unreadable ledger"))
    .mockResolvedValue(slow);

  await vi.advanceTimersByTimeAsync(checkIntervalMs - 1);
  expect(readCards).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(readCards).toHaveBeenCalledTimes(1);
  await expect.element(running).toBeVisible();
  await expect.element(unreadable).toBeVisible();

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.element(settled).toBeVisible();
  await expect.element(unreadable).not.toBeInTheDocument();

  readCards
    .mockRejectedValueOnce(new Error("Unreadable ledger"))
    .mockResolvedValue({ cards: [] });
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.element(unreadable).toBeVisible();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.element(settled).not.toBeInTheDocument();
  await expect.element(unreadable).not.toBeInTheDocument();
});

test("a stream gap holds the previous cards and the first reopened snapshot reconciles them", async () => {
  pollWithFakeTimers();
  const {
    board,
    progress,
    slow,
    readCards,
    running,
    settled,
    stream,
    unreadable,
  } = await mountFollowUpBoard();
  await expect.poll(board.subscriptionCount).toBe(1);
  const beforeGap = stream();
  beforeGap.changed(progress);
  await expect.element(running).toBeVisible();

  board.revisionStreamLost();
  await expect.poll(board.subscriptionCount).toBe(0);
  readCards.mockClear().mockRejectedValue(new Error("Unreadable ledger"));
  await vi.advanceTimersByTimeAsync(checkIntervalMs - 1);
  await expect.element(running).toBeVisible();
  expect(readCards).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await expect.poll(board.subscriptionCount).toBe(1);
  expect(readCards).toHaveBeenCalledTimes(1);
  await expect.element(unreadable).toBeVisible();
  await expect.element(running).toBeVisible();
  board.revisionUnchanged();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  expect(readCards).toHaveBeenCalledTimes(2);
  await expect.element(running).toBeVisible();
  stream().changed(slow);
  beforeGap.changed(progress);
  await expect.element(settled).toBeVisible();
  await expect.element(unreadable).not.toBeInTheDocument();
});

test("an opening card read still unanswered at the wait bound on a stream awaiting cards shows the gap and the next tick reads again", async () => {
  pollWithFakeTimers();
  let answerRetry: (answer: CiFollowUpAnswer) => void = () => {};
  const retry = new Promise<CiFollowUpAnswer>((resolve) => {
    answerRetry = resolve;
  });
  const { board, progress, readCards, running, unreadable } =
    await mountFollowUpBoard({ firstRead: new Promise(() => {}) });
  await expect.poll(board.subscriptionCount).toBe(1);
  expect(readCards).toHaveBeenCalledTimes(1);
  board.revisionUnchanged();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  expect(readCards).toHaveBeenCalledTimes(1);

  readCards.mockReturnValueOnce(retry);
  board.revisionUnchanged();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.element(unreadable).toBeVisible();
  expect(readCards).toHaveBeenCalledTimes(2);

  answerRetry(progress);
  await expect.element(running).toBeVisible();
  await expect.element(unreadable).not.toBeInTheDocument();
});

test("a card read started before the stream holds cannot overwrite a live card", async () => {
  let finishPrevious: (answer: CiFollowUpAnswer) => void = () => {};
  const previous = new Promise<CiFollowUpAnswer>((resolve) => {
    finishPrevious = resolve;
  });
  const { board, progress, slow, readCards, settled, stream } =
    await mountFollowUpBoard({ firstRead: previous });
  await expect.poll(board.subscriptionCount).toBe(1);
  await expect.poll(() => readCards.mock.calls.length).toBe(1);
  stream().changed(slow);
  finishPrevious(progress);
  await previous;
  await expect.element(settled).toBeVisible();
});
