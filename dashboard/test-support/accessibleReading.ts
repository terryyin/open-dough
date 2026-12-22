// Shared accessibility observations for Board and story-readiness journeys:
// visible focus and moving it by Tab, polite live regions, contrast from
// computed styles, and reduced-motion settling. Journeys supply their own
// fixtures and assertions.

/// <reference lib="dom" />

import { expect, type Locator, type Page } from "@playwright/test";
import { composeBackgrounds, contrastRatio } from "./composedColours.ts";

export { contrastRatio } from "./composedColours.ts";

// What the browser draws around the element that holds keyboard focus.
export async function focusIndication(page: Page) {
  return page.evaluate<{
    visible: boolean;
    style: string;
    width: number;
  }>(`(() => {
    const focused = document.activeElement;
    const style = getComputedStyle(focused);
    return {
      visible: focused.matches(":focus-visible"),
      style: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
    };
  })()`);
}

export async function expectFocusedAndIndicated(page: Page, stop: Locator) {
  await expect(stop).toBeFocused();
  const indication = await focusIndication(page);
  expect(indication.visible).toBe(true);
  expect(indication.style).not.toBe("none");
  expect(indication.width).toBeGreaterThanOrEqual(2);
}

// Each expected stop is reached by one Tab, with visible keyboard focus.
export async function expectTabOrder(
  page: Page,
  stops: Locator[],
  key: "Tab" | "Shift+Tab" = "Tab",
) {
  for (const stop of stops) {
    await page.keyboard.press(key);
    await expectFocusedAndIndicated(page, stop);
  }
}

// Moves the keyboard forward by Tab alone until `target` holds it.
export async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < 40; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement))
      return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Tab never reached the target");
}

// Puts the keyboard on `control` as a developer tabbing to it does, so its
// focus shows as keyboard focus even after a pointer last acted on the page.
export async function reachByKeyboard(control: Locator) {
  await control.focus();
  await control.page().keyboard.press("Shift+Tab");
  await control.page().keyboard.press("Tab");
}

// Whether assistive technology is offered each polite region at all, whatever
// it currently says: rendered, and not hidden by itself or anything around it.
// Each region is marked too, so that later text is known to arrive in the
// same element rather than in one inserted along with its text.
export const politeRegionsOfferedThenMarked = `(() =>
  [".read-status[role='status']", "[aria-live='polite']"].map((selector) => {
    const region = document.querySelector(selector);
    region.dataset.known = selector;
    for (let at = region; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (
        style.display === "none" ||
        style.visibility !== "visible" ||
        at.hidden ||
        at.getAttribute("aria-hidden") === "true"
      ) {
        return false;
      }
    }
    return true;
  })
)()`;

// The colour behind an element after composing translucent fills up the
// parent chain, starting at the element itself or, for what surrounds it, at
// its parent.
export async function colorBehind(
  locator: Locator,
  { includingItself }: { includingItself: boolean },
): Promise<string> {
  const backgrounds = await locator.evaluate((element, fromItself) => {
    const found: string[] = [];
    for (
      let at = fromItself ? element : element.parentElement;
      at;
      at = at.parentElement
    )
      found.push(getComputedStyle(at).backgroundColor);
    return found;
  }, includingItself);
  return composeBackgrounds(backgrounds);
}

// Normal text needs 4.5:1 against the composed colour behind it.
export async function expectReadableContrast(locator: Locator, minimum = 4.5) {
  const color = await locator.evaluate(
    (element) => getComputedStyle(element).color,
  );
  const background = await colorBehind(locator, { includingItself: true });
  expect(
    contrastRatio(color, background),
    `contrast of ${await locator.textContent()}`,
  ).toBeGreaterThanOrEqual(minimum);
}

// Detail and cards must settle immediately under reduced motion: no authored
// transition or animation that would delay placement or focus.
export async function expectImmediateMotion(locator: Locator) {
  const motion = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      transitionDuration: style.transitionDuration,
      animationDuration: style.animationDuration,
      animationName: style.animationName,
    };
  });
  expect(
    motion.animationName === "none" || motion.animationDuration === "0s",
  ).toBe(true);
  const durations = motion.transitionDuration
    .split(",")
    .map((part) => part.trim());
  for (const duration of durations) {
    expect(duration === "0s" || duration === "0ms").toBe(true);
  }
}

// A 1280 by 1024 window under 400% browser zoom lays the page out in this many
// CSS pixels, so the narrow journey is also the zoomed one.
export const zoomedWindow = { width: 320, height: 256 };

// A narrow desktop window the dashboard frame's look is checked at.
export const narrowWindow = { width: 420, height: 900 };

// A 1280 by 900 window under 200% browser zoom halves its CSS viewport to this
// and doubles the device pixels per CSS pixel (`deviceScaleFactor: 2`), so it
// lays the page out as that zoomed window does.
export const twiceZoomedWindow = { width: 640, height: 450 };
