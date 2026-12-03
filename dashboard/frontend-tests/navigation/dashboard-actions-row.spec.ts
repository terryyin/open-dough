// How the Dashboard action row arranges its parts: Recent stories, the
// selected story's work actions, a separator, Review changes and the story's
// other actions left-justified, Start session alone at the right edge, and the
// unreview question across the row.
import { expect, test } from "vitest";
import { expectTabOrder, visibleParts } from "./board-accessibility.ts";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { boardReading } from "./board-reading-page.ts";
import { boardWork, defaultTakenStory, story } from "./board-work.ts";
import { box } from "../launches/launch-layout-page.ts";
import {
  dashboardActions,
  selectedStoryActions,
} from "../page-objects/storyActions.ts";
import {
  reviewBoard,
  reviewCard,
  storyA,
} from "../stories/recently-done-review-state-mount-page.ts";

const startName = "Start session in Open Dough";
const backlogStory = story("Prepare the installer's dry run", 7);
const separator = () => dashboardActions().getByRole("separator");
// The row's shown buttons and separator, in document order.
const rowParts = () =>
  visibleParts(dashboardActions().element(), "button, [role=separator]");
const named = (part: Element) =>
  part.getAttribute("aria-label") ?? part.getAttribute("role");

test.each([
  { width: 375, height: 700 },
  { width: 1280, height: 700 },
])(
  "at $width px a selected Backlog story's Starts, a separator, Review changes and Notes read and tab after Recent stories, with Start session alone at the right edge",
  async (viewport) => {
    await mountBoardFrame(boardWork([backlogStory]), viewport);
    await boardReading.selectStory(backlogStory.title);
    await expect.element(separator()).toBeVisible();

    const parts = rowParts();
    const names = parts.map(named);
    expect(names.slice(0, 6)).toEqual([
      expect.stringMatching(/^Recent stories/),
      "Start refinement",
      "Start execution",
      "separator",
      "Review changes",
      expect.stringMatching(/^Notes/),
    ]);
    expect(names.at(-1)).toBe(startName);
    // Left-justified in reading order: along a line, then onto the next, one
    // gap apart through the separator; the last line's end leaves room before
    // Start session at the right edge.
    const [first, ...rest] = parts.map((part) => part.getBoundingClientRect());
    const session = rest.pop();
    const [, start, divider, review] = rest;
    if (!first || !start || !divider || !review || !session)
      throw new Error("Dashboard actions lack their parts.");
    rest.reduce((previous, next) => {
      if (next.top < previous.bottom)
        expect(next.left - previous.right).toBeGreaterThan(0);
      else expect(next.top).toBeGreaterThanOrEqual(previous.bottom);
      return next;
    }, first);
    const row = box(dashboardActions());
    expect(first.left).toBeCloseTo(row.left, 0);
    const gap = review.left - divider.right;
    expect(divider.left - start.right).toBeCloseTo(gap, 0);
    expect(session.right).toBeCloseTo(row.right, 0);
    expect(rest.every((part) => part.right < session.left)).toBe(true);

    const buttons = parts.filter(
      (part): part is HTMLButtonElement =>
        part instanceof HTMLButtonElement && !part.disabled,
    );
    buttons[0]?.focus();
    await expectTabOrder(buttons.slice(1));
  },
);

test("Dashboard actions offer Start session before a story is selected", async () => {
  await mountBoardFrame(boardWork([backlogStory]), {
    width: 1000,
    height: 700,
  });

  await expect
    .element(dashboardActions().getByRole("button", { name: startName }))
    .toBeVisible();
});

const doneBoard = async (title?: string) => {
  await reviewBoard().mount();
  if (title !== undefined) await reviewCard(title).select();
};
const takenBoard = async () => {
  await mountBoardFrame(boardWork([backlogStory]), {
    width: 1000,
    height: 700,
  });
  await boardReading.selectStory(defaultTakenStory.title);
};

test.each([
  { selection: "nothing selected", show: () => doneBoard() },
  { selection: "a Done story", show: () => doneBoard(storyA.title) },
  { selection: "a Taken story offering no start", show: takenBoard },
])(
  "with $selection Review changes follows Recent stories without a separator",
  async ({ show }) => {
    await show();

    await expect
      .element(
        dashboardActions().getByRole("button", { name: "Review changes" }),
      )
      .toBeVisible();
    expect(rowParts().map(named).slice(0, 2)).toEqual([
      expect.stringMatching(/^Recent stories/),
      "Review changes",
    ]);
    expect(separator().query()).toBeNull();
  },
);

test("the unreview question spans Dashboard actions without the separator", async () => {
  await reviewBoard().mount();
  const done = reviewCard(storyA.title);
  await done.select();
  await done.markAsReviewed.click();

  await done.reviewedButton.click();

  await expect.element(done.cancel).toHaveFocus();
  expect(box(selectedStoryActions()).width).toBeCloseTo(
    box(dashboardActions()).width,
    0,
  );
  expect(separator().query()).toBeNull();
});
