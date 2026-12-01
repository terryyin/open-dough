// Settled Recently done sessions rows keep their completed-story links, and so
// their Needs review cues, while their projects' catalogs are read again; a
// project's catalog is read at each check only while one of its shown rows is
// not linked. The cues themselves: ./recently-done-review-cue-mount.spec.ts.
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { boardWork } from "../navigation/board-work.ts";
import {
  cueOf,
  cueSession,
  openReviewCue,
  pollWithFakeTimers,
} from "./recently-done-review-cue-mount-page.ts";
import { linked } from "./recently-done-selection-mount-page.ts";

const projects = ["pygardon", "open-dough", "doughnut"];

test("revealing older rows keeps a settled row's Needs review while its links are read again", async () => {
  const older = Array.from(Array(24).keys(), (index) =>
    cueSession(`Older settled session ${String(index)}`, index + 100),
  );
  const frame = openReviewCue({ extra: older });
  const shown = await frame.mount();
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);
  const held = frame.pygardonCatalog.hold();

  await expect
    .poll(shown.titlesRevealingThrough(29))
    .toContain("Older settled session 23");
  await held.asked;

  expect(cueOf(shown.row(linked.title))).toBe(true);
  held.release();
  await expect
    .poll(() => cueOf(shown.row("Older settled session 23")))
    .toBe(true);
});

test("the selected project's publication keeps settled rows' Needs review while links are read again", async () => {
  const frame = openReviewCue();
  const shown = await frame.mount();
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);
  const held = frame.pygardonCatalog.hold();

  const revision = "b".repeat(40);
  shown.frame.queueSnapshot(
    makeMe.aPublishedWork.with({ ...boardWork([]), revision }).please(),
  );
  shown.frame.revisionChanged(revision);
  await held.asked;

  expect(cueOf(shown.row(linked.title))).toBe(true);
  held.release();
});

test("a quiet streaming minute reads no catalog for a project whose shown rows are all linked", async () => {
  pollWithFakeTimers();
  const frame = openReviewCue({ taken: false });
  const shown = await frame.mount();
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(projects);
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);

  expect(await frame.quietMinute(shown)).toMatchObject({
    catalogReads: 0,
    snapshotAsks: 0,
  });
  expect(shown.frame.subscriptionCount()).toBe(1);
  expect(cueOf(shown.row(linked.title))).toBe(true);
});

test("an unlinked row's project catalog is read at each check until the row links", async () => {
  pollWithFakeTimers();
  const frame = openReviewCue({ taken: false });
  frame.pygardonCatalog.fail();
  const shown = await frame.mount();
  await expect.poll(shown.frame.subscriptionCount).toBe(1);
  await shown.frame.reviewStatesStreamed(projects);

  expect((await frame.quietMinute(shown)).catalogReads).toBe(4);
  expect(cueOf(shown.row(linked.title))).toBe(false);

  frame.pygardonCatalog.answer();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  shown.frame.revisionUnchanged();
  await expect.poll(() => cueOf(shown.row(linked.title))).toBe(true);
  expect((await frame.quietMinute(shown)).catalogReads).toBe(0);
});
