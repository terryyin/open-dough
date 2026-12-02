// A selected story's review leads the toolbar with Back to Board, shows no
// Review changes, and names the story only in Recent stories' accessible name.
// Back to Board from a selected story's review, opened through Review
// changes, returns to the Board with that story still selected: from the
// no-comparison explanation by keyboard, and at 390px by a tap. Pressed on a
// review address before published work is read, it hands the keyboard to
// Review changes once that shows. Pressed after that read failed, or before
// it while it then fails, a later recovery shows Review changes and leaves the
// keyboard where it is.

import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { PublishedWork } from "../../src/publishedWork.ts";
import { ReadProblem } from "../../src/readProblem.ts";
import { inertCiReads } from "../intent/intent-ci-status-fixtures.ts";
import { onRecoveryClock } from "../intent/intent-read-recovery-page.tsx";
import { startSession } from "../launches/ad-hoc-launch-page.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { holdPublishedSnapshot } from "../navigation/board-frame-observation-supply.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork } from "../navigation/board-work.ts";
import { recentStories } from "../navigation/dashboard-header-reading.ts";
import {
  backToBoard,
  expectBoardWith,
  expectReviewToolbar,
  returnToBoard,
  reviewChanges,
} from "./back-to-board-page.ts";
import {
  backlog,
  expectFirstChangedFile,
  mountTakenReview,
  noComparison,
  openBacklogReview,
  phone,
  selectStory,
  taken,
  wide,
} from "./selected-story-review-mount.ts";

test("a selected story's review toolbar leads with Back to Board and names the story only in Recent stories' accessible name", async () => {
  await openBacklogReview();

  await expectReviewToolbar();
  await expect
    .element(recentStories)
    .toHaveAccessibleName(`Recent stories, ${backlog.title}`);
});

test("Back to Board from the no-comparison explanation returns to the Board with the story selected", async () => {
  await openBacklogReview();
  await expect
    .element(noComparison())
    .toHaveTextContent("No comparison is available.");

  await returnToBoard("keyboard");
  await expectBoardWith(backlog.title);
});

test("at 390px a tap on Back to Board returns from the story's comparison with the story selected", async () => {
  const asked = await mountTakenReview(wide);
  await selectStory(taken.title);
  await page.viewport(phone.width, phone.height);
  await reviewChanges.click();
  await expectFirstChangedFile(asked);

  await returnToBoard("pointer");
  await expectBoardWith(taken.title);
});

function reviewAddress(project: string) {
  const original = location.href;
  const state: unknown = history.state;
  const url = new URL(original);
  url.searchParams.set("project", project);
  url.searchParams.set("perspective", "intent");
  history.replaceState(state, "", url);
  onTestFinished(() => {
    history.replaceState(state, "", original);
  });
}

test("Back to Board pressed on a review address before published work is read focuses Review changes once it shows", async () => {
  const work = boardWork([backlog]);
  const held = holdPublishedSnapshot(work);
  reviewAddress(work.source.id);
  await mountBoardFrame(
    work,
    wide,
    "stories",
    {},
    { initialSnapshot: held.snapshot, ci: inertCiReads() },
  );
  await expect.element(backToBoard).toBeVisible();
  expect(reviewChanges.query()).toBeNull();

  await returnToBoard("keyboard");
  expect(reviewChanges.query()).toBeNull();
  held.release();
  await expectBoardWith(undefined);
  await expect.element(storyCard(backlog.title)).toBeVisible();
});

function boardOnReviewAddress(initialSnapshot: Promise<PublishedWork> | Error) {
  const work = boardWork([backlog]);
  reviewAddress(work.source.id);
  return mountBoardFrame(
    work,
    wide,
    "stories",
    {},
    { initialSnapshot, ci: inertCiReads() },
  ).then(() => work);
}

const unanswered = () =>
  new ReadProblem("did not answer", undefined, "transient");

async function chooseStartSession(work: PublishedWork) {
  const chosen = startSession(work.source.label);
  await expect.element(chosen).toBeVisible();
  (chosen.element() as HTMLElement).focus();
  return chosen;
}

test("Back to Board pressed after the published read failed leaves the keyboard on the chosen control when recovery shows Review changes", async () => {
  onRecoveryClock();
  const work = await boardOnReviewAddress(unanswered());
  await returnToBoard("keyboard");
  const chosen = await chooseStartSession(work);

  await vi.advanceTimersByTimeAsync(16_000);
  await expect.element(reviewChanges).toBeVisible();
  await expect.element(chosen).toHaveFocus();
});

test("Back to Board pressed before the published read fails leaves the keyboard on the chosen control when recovery shows Review changes", async () => {
  onRecoveryClock();
  let fail: (problem: ReadProblem) => void = () => {};
  const work = await boardOnReviewAddress(
    new Promise<PublishedWork>((...settle) => {
      fail = settle[1];
    }),
  );
  await returnToBoard("keyboard");
  fail(unanswered());
  const chosen = await chooseStartSession(work);

  await vi.advanceTimersByTimeAsync(16_000);
  await expect.element(reviewChanges).toBeVisible();
  await expect.element(chosen).toHaveFocus();
});
