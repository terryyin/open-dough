// On a desktop's fine pointer, the selected Done story's toolbar review
// action stands like Notes: as tall, top-aligned, with its icon above its
// label; Mark as reviewed keeps the red of a session's Mark as reviewed.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { expectIconAboveLabel } from "../navigation/dashboard-header-reading.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { heldSessions } from "../sessions/recently-done-column-page.ts";
import {
  doneSessionOf,
  expectSitsLikeNotes,
  reviewBoard,
  reviewCard,
  storyA,
} from "./recently-done-review-state-mount-page.ts";

const background = (element: Element) =>
  getComputedStyle(element).backgroundColor;

test("the review action sits like Notes in the toolbar", async () => {
  await reviewBoard().mount();
  const a = reviewCard(storyA.title);
  await a.activate();
  await expectSitsLikeNotes(a, a.markAsReviewed);
  expectIconAboveLabel(a.markAsReviewed);
  await activateButton(a.markAsReviewed);
  await expectSitsLikeNotes(a, a.reviewedButton);
  expectIconAboveLabel(a.reviewedButton);
});

test("the toolbar's Mark as reviewed shares a session's Mark as reviewed red", async () => {
  await reviewBoard({
    answer: makeMe.aMachineAnswer
      .observingUnavailable(doneSessionOf(storyA, "executed", 20))
      .please(),
  }).mount();
  const a = reviewCard(storyA.title);
  const session = heldSessions(storyA.title).getByRole("button", {
    name: "Mark as reviewed",
    exact: true,
  });
  await expect.element(session).toBeVisible();
  await a.activate();
  await expect.element(a.markAsReviewed).toBeVisible();
  expect(background(a.markAsReviewed.element())).toBe(
    background(session.element()),
  );
});
