// A done card's review on a phone's touch screen: the portrait Board reached
// by taps, as the phone review cases operate it.
import { expect } from "vitest";
import type { Locator } from "vitest/browser";
import { reducedBoardMotion } from "../navigation/board-mount.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import {
  portrait,
  tapWhereShown,
  useTouchScreen,
} from "../navigation/board-touch-page.ts";
import {
  reviewBoard,
  reviewCard,
  type storyA,
} from "./recently-done-review-state-mount-page.ts";

// Taps `control` once its centre shows it.
export async function tapOnceShown(control: Locator) {
  const shownAtItsCenter = () => {
    const element = control.query();
    if (element === null) return false;
    const { x, y, width, height } = element.getBoundingClientRect();
    return element.contains(
      document.elementFromPoint(x + width / 2, y + height / 2),
    );
  };
  await expect.poll(shownAtItsCenter).toBe(true);
  await tapWhereShown(control.element());
}

// `story`'s done card, selected on a phone's portrait Board.
export async function selectedOnPhone(story: typeof storyA) {
  await useTouchScreen();
  // Columns switch without sliding, so a later tap lands where its control
  // rests.
  await reducedBoardMotion();
  await reviewBoard({ viewport: portrait }).mount();
  // The phone Board shows one column; its column controls step to the next.
  for (const column of ["Taken", "Recently done"] as const)
    await activateButton(boardReading.control(column));
  const card = reviewCard(story.title);
  await card.activate();
  return card;
}
