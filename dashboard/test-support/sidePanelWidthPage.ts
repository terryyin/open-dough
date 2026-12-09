// The side panel's resize divider and widths as shown. Width scenarios use
// sidePanelWidthPage; the functions are that object's actions, and other
// journeys import the one action they need.

import type { Locator, Page } from "@playwright/test";
import { box } from "./pageLayout.ts";
import { terminalScreenParts } from "./terminalScreenPage.ts";
import { expect } from "./support/preparationPage.ts";

export const wideWindow = { width: 1440, height: 900 };
// Neither side is narrower than this, in CSS px (20rem).
export const usableMinimum = 320;
// One Left or Right key (2rem).
export const keyStep = 32;

import {
  control,
  expectBoardUnreachableBehindCovering,
  expectCovering,
  expectCoveringFillsWindow,
  panelDivider,
  resizeUntilArranged,
} from "./sidePanelFrame.ts";

export {
  control,
  expectBoardUnreachableBehindCovering,
  expectCovering,
  expectCoveringFillsWindow,
  panelDivider,
  resizeUntilArranged,
};

// The page column and the panel, side by side, as shown.
export async function split(page: Page, panel: Locator) {
  const [pageColumn, shown] = await Promise.all([
    box(page.locator(".page-column")),
    box(panel),
  ]);
  return { pageColumn: pageColumn.width, sidePanel: shown.width };
}

// Drags the divider sideways by `by` px with the mouse and releases it there,
// off the divider.
export async function dragDivider(page: Page, by: number) {
  const { x, y, width, height } = await box(panelDivider(page));
  const from = { x: x + width / 2, y: y + height / 2 };
  await page.mouse.move(from.x, from.y);
  expect(
    await panelDivider(page).evaluate((element) => {
      const at = element.getBoundingClientRect();
      const target = document.elementFromPoint(
        at.x + at.width / 2,
        at.y + at.height / 2,
      );
      return { reached: target === element, target: target?.className };
    }),
    "the pointer reaches the Panel divider",
  ).toEqual({ reached: true, target: "resize-divider panel-divider" });
  await page.mouse.down();
  await page.mouse.move(from.x + by, from.y, { steps: 8 });
  await page.mouse.up();
  return { x: from.x + by, y: from.y };
}

// Cancels a held mouse drag, then moves by the caller's distance. The caller
// observes the cancelled width before releasing the mouse button.
export async function cancelDividerDrag(
  page: Page,
  { pointerId, by, steps }: { pointerId: number; by: number; steps: number },
) {
  const divider = panelDivider(page);
  const { x, y, width, height } = await box(divider);
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await divider.dispatchEvent("pointercancel", { pointerId });
  await page.mouse.move(x + by, y + height / 2, { steps });
}

export async function focusDivider(
  within: Page | Locator,
  options: { exact?: boolean } = {},
) {
  await panelDivider(within, options).focus();
}

// Uses the keyboard where the scenario left it. No implicit focus transfer:
// the caller can prove Tab reached the divider before resizing it.
export async function pressDividerKey(page: Page, key: string, count = 1) {
  for (let press = 0; press < count; press += 1) await page.keyboard.press(key);
}

// Earlier output the terminal still holds, however many size lines the session
// printed after it: read by scrolling up over the terminal's history, which
// leaves the keyboard where it is. One wheel step scrolls only about five
// lines, and CI's session prints a size line for each resize, so each try
// scrolls many steps at a fixed short interval rather than backing off.
export async function expectStillHolds(terminal: Locator, text: string) {
  const { rows, screen } = terminalScreenParts(terminal);
  await screen.hover();
  await expect(async () => {
    for (let step = 0; step < 10; step += 1)
      await terminal.page().mouse.wheel(0, -1000);
    await expect(rows).toContainText(text, { timeout: 100 });
  }).toPass({ intervals: [100] });
}

export async function expectWidth(panel: Locator, width: number) {
  await expect
    .poll(async () => Math.round((await box(panel)).width))
    .toBe(width);
}

export async function expectDividerSays(page: Page, width: number) {
  const divider = panelDivider(page);
  await expect(divider).toHaveAttribute("aria-valuenow", String(width));
  await expect(divider).toHaveAttribute(
    "aria-valuetext",
    `${width} pixels wide`,
  );
}

// The Panel divider and the width it chooses on one page. Expected widths,
// the split's measured columns and a review's request log stay with the
// scenario; frame covering and resize stay implemented in ./sidePanelFrame.ts.
export function sidePanelWidthPage(page: Page) {
  return {
    wideWindow,
    usableMinimum,
    keyStep,
    divider: panelDivider(page),
    dragDivider: (by: number) => dragDivider(page, by),
    cancelDividerDrag: (drag: {
      pointerId: number;
      by: number;
      steps: number;
    }) => cancelDividerDrag(page, drag),
    focusDivider: () => focusDivider(page),
    pressDividerKey: (key: string, count = 1) =>
      pressDividerKey(page, key, count),
    split: (panel: Locator) => split(page, panel),
    expectWidth: (panel: Locator, shown: number) => expectWidth(panel, shown),
    expectDividerSays: (shown: number) => expectDividerSays(page, shown),
    expectCovering: (panel: Locator) => expectCovering(panel),
    expectCoveringFillsWindow: (
      panel: Locator,
      pageParts: { readonly banner: Locator; readonly board: Locator },
    ) => expectCoveringFillsWindow(panel, pageParts),
    resizeUntilArranged: (
      panel: Locator,
      view: { readonly width: number; readonly height: number },
    ) => resizeUntilArranged(panel, view),
    control: (panel: Locator, name: string) => control(panel, name),
  };
}
