// Shared assertions for a story card's two separate states: the selected
// story's highlight (the class, its inset accent ring and pale fill), and
// inspection (its open detail and Inspect story's expanded state).

import type { Locator, Page } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import { inspectionToggle } from "./storyCardControls.ts";

// A click on the card's own heading is a click on its empty area, which
// selects its story or clears that selection.
export const emptyArea = (card: Locator) =>
  card.getByRole("heading", { level: 3 }).first();

// The open detail of a story card, or of any card on a page.
export const storyDetail = (scope: Locator | Page) =>
  scope.getByRole("region", { name: /^Detail for / });

// Whether the card's story is the page's selection, read without waiting.
export async function isSelected(card: Locator): Promise<boolean> {
  return /\bstory-card-selected\b/.test(
    (await card.getAttribute("class")) ?? "",
  );
}

export async function expectSelected(card: Locator, on: boolean) {
  if (on) {
    await expect(card).toHaveClass(/story-card-selected/);
    const { boxShadow, background, accentSoft } = await card.evaluate(
      (element) => {
        const style = getComputedStyle(element);
        const probe = document.createElement("span");
        probe.style.backgroundColor = "var(--accent-soft)";
        element.append(probe);
        const accentSoft = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return {
          boxShadow: style.boxShadow,
          background: style.backgroundColor,
          accentSoft,
        };
      },
    );
    expect(boxShadow).toMatch(/inset/);
    expect(background).toBe(accentSoft);
  } else {
    await expect(card).not.toHaveClass(/story-card-selected/);
  }
}

export async function expectInspected(card: Locator, open: boolean) {
  await expect(inspectionToggle(card)).toHaveAttribute(
    "aria-expanded",
    String(open),
  );
  await expect(storyDetail(card)).toHaveCount(open ? 1 : 0);
}

// Tap the card's empty area, whose heading identifies it. It is card content,
// rather than a separately sized control.
export async function tapCardEmptyArea(card: Locator) {
  await emptyArea(card).tap();
}
