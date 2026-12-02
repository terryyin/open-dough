// On a desktop's fine pointer, the selected Done story's toolbar review
// action stands like Notes: as tall, top-aligned, with its icon above its
// label; Mark as reviewed keeps the problem red.
import { expect, test } from "vitest";
import { expectIconAboveLabel } from "../navigation/dashboard-header-reading.ts";
import {
  expectSitsLikeNotes,
  reviewBoard,
  reviewCard,
  storyA,
} from "./recently-done-review-state-mount-page.ts";

test("the review action sits like Notes in the toolbar", async () => {
  await reviewBoard().mount();
  const a = reviewCard(storyA.title);
  await a.select();
  await expectSitsLikeNotes(a, a.markAsReviewed);
  expectIconAboveLabel(a.markAsReviewed);
  expect(getComputedStyle(a.markAsReviewed.element()).backgroundColor).toBe(
    "rgb(155, 28, 28)",
  );
  await a.markAsReviewed.click();
  await expectSitsLikeNotes(a, a.reviewedButton);
  expectIconAboveLabel(a.reviewedButton);
});
