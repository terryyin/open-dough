// Select a Recently done card and open its Intent without waiting for its
// evidence reads. Callers own the readiness of the view they consume.
// The page arrives on the address's Intent, returns to the Board to select
// the card, and goes back in browser history to that Intent, which then
// opens the newly selected story at its CI comparison. Request accounting
// leaves out that arrival's Project Intent reads (./doneStoryPrecondition.ts).

import type { Page } from "@playwright/test";
import { showColumn } from "../boardPage.ts";
import { parts } from "../dashboardPage.ts";
import { expect } from "../dashboardTest.ts";
import { emptyArea, expectSelected } from "../storyCardSelection.ts";
import { openUntilRead } from "../pageRequestNotes.ts";
import { returnToBoard } from "../reviewChangesPage.ts";
import { duringDoneStoryPrecondition } from "./doneStoryPrecondition.ts";

const intentAddress = (address: string) =>
  address.includes("?")
    ? `${address}&perspective=intent`
    : `${address.replace(/\/?$/, "/")}?perspective=intent`;

export async function selectDoneStoryInIntent(
  page: Page,
  title = "Story A",
  beforeIntent?: () => Promise<void>,
  address = "/",
) {
  await duringDoneStoryPrecondition(page, async () => {
    await openUntilRead(page, intentAddress(address));
    await returnToBoard(page);
  });
  await showColumn(page, "Recently done");
  const { recentlyDone, intent } = parts(page);
  const card = recentlyDone.getByRole("article", { name: title, exact: true });
  await emptyArea(card).click();
  await expectSelected(card, true);
  if (beforeIntent !== undefined) await beforeIntent();
  await page.goBack();
  await expect(intent).toBeVisible();
  const panel = intent.getByRole("region", {
    name: "CI timing comparison",
    exact: true,
  });
  return { intent, panel, card };
}
