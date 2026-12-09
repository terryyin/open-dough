// Reading down the long Board as a developer does: wheeling its own scroll
// region by a distance or pressing a reading key, and
// seeing where the reading or another move stops, while the document itself
// stays still and a column paging control stays in sight. The Board's scroll
// place and extent, and wheeling to a place or its end, are in ./boardPage.ts;
// journeys supply every expected place, key and column.

import type { Page } from "@playwright/test";
import { expect } from "./dashboardTest.ts";
import { boardScroll, scrollYOf } from "./boardPage.ts";

// Waits until the Board's scroll place reads the same twice in a row: the
// movement a press or wheel began has ended.
export async function untilBoardRests(page: Page) {
  let last: number | undefined;
  await expect
    .poll(async () => {
      const now = await scrollYOf(page);
      const still = now === last;
      last = now;
      return still;
    }, "the Board comes to rest")
    .toBe(true);
}

// Where a reading key moves the page: the Board's own scroll region, or the
// ordinary document a journey compares the Board with.
export type ReadingRegion = "board" | "document";

// Hears `region` from before a movement: whether it scrolled, and when its
// scrolling ended (`scrollend`), so a quick scroll cannot end unheard.
async function hearScrolling(page: Page, region: ReadingRegion) {
  const scroller =
    region === "document" ? page.locator(":root") : boardScroll(page);
  return scroller.evaluateHandle((element, ofDocument) => {
    const target = ofDocument ? element.ownerDocument : element;
    let moved = false;
    target.addEventListener(
      "scroll",
      () => {
        moved = true;
      },
      { once: true },
    );
    return {
      moved: () => moved,
      ended: new Promise<void>((resolve) => {
        target.addEventListener(
          "scrollend",
          () => {
            resolve();
          },
          { once: true },
        );
      }),
    };
  }, region === "document");
}

// Runs in the page: returns once it has drawn two more frames.
async function twoDrawnFrames() {
  for (let frame = 0; frame < 2; frame += 1)
    await new Promise((drawn) => requestAnimationFrame(drawn));
}

// Watches the Board from before a movement, such as Show latest 10's move
// to the heading: the returned wait ends two drawn frames after it is
// asked, or, when the Board scrolled, once that scrolling has ended. A place
// read sooner can be a move short.
export async function watchBoardScroll(page: Page) {
  const scrolling = await hearScrolling(page, "board");
  return async () => {
    await page.evaluate(twoDrawnFrames);
    await scrolling.evaluate(({ moved, ended }) =>
      moved() ? ended : undefined,
    );
    await scrolling.dispose();
  };
}

// The document never scrolls: the Board, or another region that scrolls on
// its own, moves inside a still page.
export async function expectDocumentStill(page: Page) {
  expect(
    await page.evaluate(() => scrollY),
    "the document's own scroll place",
  ).toBe(0);
}
