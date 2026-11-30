// Back to Board from a selected story's review, opened through Review
// changes, returns to the Board with that story still selected: from the
// no-comparison explanation by keyboard, and at 390px by a tap. Pressed on a
// review address before published work is read, it hands the keyboard to
// Review changes once that shows.

import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { inertCiReads } from "../intent/intent-ci-status-fixtures.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { holdPublishedSnapshot } from "../navigation/board-frame-observation-supply.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork } from "../navigation/board-work.ts";
import {
  backToBoard,
  expectBoardWith,
  returnToBoard,
} from "./back-to-board-page.ts";
import {
  backlog,
  expectFirstChangedFile,
  mountTakenReview,
  noComparison,
  openBacklogReview,
  phone,
  reviewChanges,
  selectStory,
  taken,
  wide,
} from "./selected-story-review-mount.ts";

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
  await reviewChanges().click();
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
  expect(reviewChanges().query()).toBeNull();

  await returnToBoard("keyboard");
  expect(reviewChanges().query()).toBeNull();
  held.release();
  await expectBoardWith(undefined);
  await expect.element(storyCard(backlog.title)).toBeVisible();
});
