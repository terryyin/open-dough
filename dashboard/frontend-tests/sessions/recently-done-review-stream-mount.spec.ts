// A page holding the revision stream shows its projects' review states from
// the stream: a quiet minute reads none again, and a stream gap keeps the
// shown cues until the reopened stream's states reconcile them. Pages without
// the stream's states read at their recurring check:
// ./recently-done-review-cue-mount.spec.ts.
import { expect, test, vi } from "vitest";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import {
  cueOf,
  localSessionTitle,
  openReviewCue,
  pollWithFakeTimers,
} from "./recently-done-review-cue-mount-page.ts";
import { linked } from "./recently-done-selection-mount-page.ts";

// Every configured project, as the stream answers them.
const projects = ["pygardon", "open-dough", "doughnut"];

test("a quiet streaming minute reads no review states once the stream answers them", async () => {
  pollWithFakeTimers();
  const frame = openReviewCue();
  const shown = await frame.mount();
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(projects);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);

  expect((await frame.quietMinute(shown)).reviewReads).toEqual([]);
  expect(cueOf(shown.row(linked.title))).toBe(true);
});

test("a review read answering after a newer streamed change keeps the streamed cue", async () => {
  const frame = openReviewCue();
  const held = frame.pygardonReview.hold();
  const shown = await frame.mount();
  await held.asked;
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(["open-dough"]);
  await frame.savedElsewhere("pygardon", {
    identity: linked.identity,
    reviewed: true,
  });
  await shown.frame.reviewStatesStreamed(["pygardon"]);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(false);
  expect(cueOf(shown.row(localSessionTitle))).toBe(false);

  held.release();
  await frame.savedElsewhere("open-dough", {
    identity: linked.identity,
    reviewed: false,
  });
  await shown.frame.reviewStatesStreamed(["open-dough"]);

  await expect.poll(() => cueOf(shown.row(localSessionTitle))).toBe(true);
  expect(cueOf(shown.row(linked.title))).toBe(false);
});

test("a stream gap keeps the shown cues, and the reopened stream's states reconcile them", async () => {
  pollWithFakeTimers();
  const frame = openReviewCue();
  const shown = await frame.mount();
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(projects);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);

  shown.frame.revisionStreamLost();
  await frame.savedElsewhere("pygardon", {
    identity: linked.identity,
    reviewed: true,
  });
  frame.pygardonReview.hold();
  vi.advanceTimersByTime(checkIntervalMs - 1);
  expect(cueOf(shown.row(linked.title))).toBe(true);

  vi.advanceTimersByTime(1);
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(projects);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(false);
});

test("a streamed change of one project leaves another project's shown cues as they were", async () => {
  const frame = openReviewCue();
  const shown = await frame.mount();
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(projects);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);
  expect(cueOf(shown.row(localSessionTitle))).toBe(false);

  await frame.savedElsewhere("open-dough", {
    identity: linked.identity,
    reviewed: false,
  });
  await shown.frame.reviewStatesStreamed(["open-dough"]);

  await expect.poll(() => cueOf(shown.row(localSessionTitle))).toBe(true);
  expect(cueOf(shown.row(linked.title))).toBe(true);
});
