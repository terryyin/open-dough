// With files shown on a fine-pointer desktop, the Files sidebar's first row
// (Home, Intent only, Changes only) and a selected file's Purpose and Proof
// tab row end at the same height.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  deepFile,
  openIntentFileLayout,
} from "./intent-file-layout-fixture.ts";
import { intentStoryCompare } from "./intent-story-compare-page.ts";
import { activateButton } from "../page-objects/activateButton.ts";

const bottom = (element: Element) => element.getBoundingClientRect().bottom;

async function expectRowsEndTogether() {
  const story = intentStoryCompare();
  const filesRow = story.sidebar.getByRole("group", { name: "Files actions" });
  const tabs = page.getByRole("tablist", {
    name: "Purpose and Proof",
    exact: true,
  });
  await expect.element(filesRow).toBeVisible();
  await expect.element(tabs).toBeVisible();
  await expect
    .poll(() => Math.abs(bottom(filesRow.element()) - bottom(tabs.element())))
    .toBeLessThanOrEqual(1);
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 720 },
]) {
  test(`at ${viewport.width} px the Files row ends with the Purpose and Proof tabs`, async () => {
    await openIntentFileLayout({ viewport });
    const story = intentStoryCompare();
    await story.browseFiles();
    await activateButton(story.file(deepFile));
    await story.browseFiles();
    await expectRowsEndTogether();
  });
}
