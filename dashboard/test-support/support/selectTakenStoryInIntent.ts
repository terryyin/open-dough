// Opens a published Taken story's Changes view from the Board.

import { openSelectedStoryHome } from "../recentStoriesPage.ts";
import type { Page } from "@playwright/test";
import { storyA } from "../../../Distribution/tests/support/queued-repository.mjs";
import { parts } from "../dashboardPage.ts";
import { browseStoryFiles, expectStoryTab } from "../intentModePage.ts";
import { emptyArea, expectSelected } from "../storyCardSelection.ts";
import { storyCard } from "../storyCardControls.ts";
import { expectStoryComparisonRead } from "./intentStoryPage.ts";
import { openBacklog, type BoardOrigin } from "./sessionDialog.ts";

export async function selectTakenStoryInIntent(
  page: Page,
  origin: BoardOrigin,
) {
  await openBacklog(page, origin);
  const card = storyCard(parts(page).taken, storyA.title);
  await emptyArea(card).click();
  await expectSelected(card, true);
  const intent = await openSelectedStoryHome(page);
  await expectStoryTab(intent, "CI comparison");
  await browseStoryFiles(intent);
  await expectStoryComparisonRead(intent);
  return { card, intent };
}
