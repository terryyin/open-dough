// With files shown on a touch device (coarse pointer), the Files sidebar's
// first row (Home, Intent only, Changes only) and a selected file's Purpose
// and Proof tab row end at the same height.
import { test } from "vitest";
import {
  deepFile,
  openIntentFileLayout,
} from "./intent-file-layout-fixture.ts";
import {
  expectRowsEndTogether,
  intentStoryCompare,
} from "./intent-story-compare-page.ts";
import { activateButton } from "../page-objects/activateButton.ts";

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
