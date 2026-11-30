// The selected Recently done story's review control lives in Selected story
// actions. No selection, or a selected story the list does not hold, offers
// none. Switching selection drops an open question, and a save stays with the
// story that started it.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  reviewBoard,
  reviewCard,
  storyA,
  storyB,
} from "./recently-done-review-state-mount-page.ts";

const takenTitle = "Repair the installer's update report";

test("no selection and a story the list does not hold supply no review action", async () => {
  await reviewBoard().mount();
  const a = reviewCard(storyA.title);
  const taken = page.getByRole("article", { name: takenTitle, exact: true });
  await expect.element(a.markAsReviewed).not.toBeInTheDocument();
  await expect.element(a.cardReviewControl).not.toBeInTheDocument();
  await taken.getByRole("heading", { level: 3 }).click();
  await expect
    .poll(() => taken.element().classList.contains("story-card-selected"))
    .toBe(true);
  await expect.element(a.markAsReviewed).not.toBeInTheDocument();
  await expect.element(a.reviewedButton).not.toBeInTheDocument();
  await a.select();
  await expect.element(a.markAsReviewed).toBeVisible();
  await expect.element(a.cardReviewControl).not.toBeInTheDocument();
  await a.emptyArea.click();
  await expect.poll(() => a.selected()).toBe(false);
  await expect.element(a.markAsReviewed).not.toBeInTheDocument();
});

test("changing the selection drops the question and leaves an outstanding save on its story", async () => {
  const board = reviewBoard();
  await board.mount();
  const a = reviewCard(storyA.title);
  const b = reviewCard(storyB.title);
  await a.select();
  await a.markAsReviewed.click();
  await expect.element(a.reviewedButton).toBeVisible();
  await a.reviewedButton.click();
  await expect.element(a.cancel).toHaveFocus();
  await b.select();
  await expect.element(b.question).not.toBeInTheDocument();
  expect(document.activeElement).not.toBe(b.markAsReviewed.query());
  await expect.element(b.markAsReviewed).toBeVisible();

  const release = board.holdNextChange();
  await b.markAsReviewed.click();
  await a.select();
  expect(board.changes.at(-1)).toBe(`open-dough ${storyB.identity} true`);
  expect(document.activeElement).not.toBe(a.reviewedButton.query());
  release();
  await expect.element(a.reviewedButton).toBeVisible();
  await b.select();
  await expect.element(b.reviewedButton).toBeVisible();
  expect(document.activeElement).not.toBe(b.reviewedButton.query());
});
