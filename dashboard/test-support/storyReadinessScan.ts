// The story readiness scan view at reading widths: a card reads whole beside
// its badges, the action row's Inspect story and Notes read in order, and the
// keyboard goes from the row to the card's detail and back.

import { expect, type Locator, type Page } from "@playwright/test";
import {
  expectFocusedAndIndicated,
  expectTabOrder,
  narrowWindow,
  twiceZoomedWindow,
} from "./accessibleReading.ts";
import {
  expectInReadingOrder,
  expectNoSidewaysScrollAndWholeText,
} from "./pageLayout.ts";
import {
  canonicalRecord,
  hideDetail,
  inspectionToggle,
  storyCard,
  reviewChanges,
  storyFollowUp,
  storyHideDetail,
  storyInspect,
  storyNotesControl,
  storyStart,
} from "./storyCardControls.ts";
import { parts } from "./dashboardParts.ts";
import { expectBadges } from "./storyCardFacts.ts";
import { plannedBlocked, plannedReady } from "./storyReadinessFixture.ts";
import { showColumn } from "./boardPage.ts";

// At 420px and at the 640x450 proxy for 200% browser zoom, a card's scan view
// reads whole beside its badges, and once the action row's Inspect story opens
// the detail, the keyboard goes through the card's actions to its source links.
export async function expectScanToDetailAt420AndTwiceZoom(
  page: Page,
  taken: Locator,
  backlog: Locator,
) {
  const readyCard = storyCard(taken, plannedReady.title);
  const blockedCard = storyCard(backlog, plannedBlocked.title);
  for (const window of [narrowWindow, twiceZoomedWindow]) {
    await page.setViewportSize(window);
    if (
      (await readyCard.getByRole("region", { name: /^Detail for / }).count()) >
      0
    )
      await hideDetail(readyCard);
    await expectNoSidewaysScrollAndWholeText(page);
    await expect(
      readyCard.getByRole("heading", { name: plannedReady.title }),
    ).toBeVisible();
    await expect(readyCard).toContainText("0 of 5 slices recorded complete");
    await expectBadges(readyCard, { shown: ["Ready for execution"] });
    await expect(blockedCard.getByText("Priority 2")).toBeVisible();
    await expectBadges(blockedCard, { shown: ["Not ready"] });
    // Not ready leaves the row's Start execution enabled, and the row's
    // Inspect story and Notes read in order, whole, within the row.
    await expect(await storyStart(blockedCard, "execution")).toBeEnabled();
    await expectInReadingOrder(parts(page).dashboardActions, [
      await inspectionToggle(blockedCard),
      await storyNotesControl(blockedCard),
    ]);
    // Secondary facts wait in the detail.
    await expect(readyCard).not.toContainText(plannedReady.identity);
    await expect(readyCard.getByRole("link")).toHaveCount(0);

    // In the card, shown by its column's paging control, once the row's
    // Inspect story opens its detail, the keyboard visits Follow up and Review
    // changes before the detail's source links.
    await showColumn(page, "Taken");
    const inspect = await storyInspect(readyCard);
    await inspect.focus();
    await page.keyboard.press("Enter");
    const detail = readyCard.getByRole("region", {
      name: `Detail for ${plannedReady.title}`,
    });
    await expect(detail).toContainText(plannedReady.identity);
    const canonical = canonicalRecord(detail);
    const review = reviewChanges(readyCard);
    await readyCard.focus();
    await expectTabOrder(page, [storyFollowUp(readyCard), review, canonical]);
    await expect(canonical).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScrollAndWholeText(page);
    await expectTabOrder(page, [review, storyFollowUp(readyCard)], "Shift+Tab");
    // The row's Hide detail, from the keyboard, keeps the keyboard there.
    const hide = await storyHideDetail(readyCard);
    await hide.focus();
    await page.keyboard.press("Enter");
    await expect(detail).toHaveCount(0);
    const inspectAgain = await storyInspect(readyCard);
    await expect(inspectAgain).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expectFocusedAndIndicated(page, inspectAgain);
    // The next window selects the blocked story from its Backlog card again.
    await showColumn(page, "Backlog");
  }
}
