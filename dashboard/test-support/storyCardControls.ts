// Where a story's controls are: every one is in the Dashboard action row's
// Selected story actions, reached by selecting the story's card. A Backlog
// story's Starts, a Taken story's kept Start, Open terminal and Follow up,
// and any story's Inspect story and Notes. Inspect story opens the card's
// detail from the snapshot already read and is named Hide detail while that
// detail is open. Each card's detail opens on its own, and several can be
// open at once.

import { expect, type Locator, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { box } from "./partArrangement.ts";
import { tapWhereShown } from "./pageLayout.ts";
import { showColumn } from "./boardColumnNavigation.ts";
import {
  storyActionNames as names,
  type StoryWorkflow,
} from "./storyActionNames.ts";
import { storyNotesNames } from "./storyNotesNames.ts";

// A Story card in `region` (the Board or one of its columns), by its title.
export const storyCard = (region: Locator, title: string) =>
  region.getByRole("article", { name: title, exact: true });

// The Story card holding `part`, such as one of its Session entries.
export const storyCardOf = (part: Locator) =>
  part.locator("xpath=ancestor::article[1]");

// A click on the card's own heading is a click on its empty area, which
// selects its story or clears that selection.
export const emptyArea = (card: Locator) =>
  card.getByRole("heading", { level: 3 }).first();

// The class a selected story's card holds.
export const selectedCard = /\bstory-card-selected\b/;

// Selects the card's story unless it is already selected.
export async function selectStory(card: Locator) {
  if (!selectedCard.test((await card.getAttribute("class")) ?? ""))
    await emptyArea(card).click();
  await expect(card).toHaveClass(selectedCard);
}

// Selects the Taken story of `entry`, any part of its card, unless it is
// already the selection. Where the Board has no room for every column, the
// developer first pages to Taken.
export async function selectTakenStory(entry: Locator) {
  const card = storyCardOf(entry);
  if (selectedCard.test((await card.getAttribute("class")) ?? "")) return;
  await showColumn(entry.page(), "Taken");
  await selectStory(card);
}

// The Dashboard action row's Selected story actions, and the action named
// `name` among them, shown while a story is selected.
export const selectedStoryActions = (page: Page) =>
  parts(page).dashboardActions.getByRole("group", {
    name: names.selectedStoryActions,
    exact: true,
  });
export const selectedStoryAction = (page: Page, name: string) =>
  selectedStoryActions(page).getByRole("button", { name, exact: true });

// The row's control named `name` for the card's story, reached by selecting
// the story. Re-find it after another selection.
async function rowActionOf(card: Locator, name: string | RegExp) {
  await selectStory(card);
  return selectedStoryActions(card.page()).getByRole("button", { name });
}

// Selects the Taken card's story and answers the row's action named `name`,
// such as Open terminal, its kept Start execution or Follow up.
export async function selectedTakenAction(
  card: Locator,
  name: string,
): Promise<Locator> {
  await selectTakenStory(card.getByRole("heading").first());
  return selectedStoryAction(card.page(), name);
}

// The selected Taken story's whole-story Follow up, offered once none of its
// retained sessions opens a terminal.
export const selectedTakenFollowUp = (card: Locator): Promise<Locator> =>
  selectedTakenAction(card, "Follow up");

// The whole-story Follow up that used to live in the card's Story actions.
export const cardStoryFollowUp = (card: Locator, storyName: string): Locator =>
  card.getByRole("group", { name: "Story actions" }).getByRole("button", {
    name: `Follow up ${storyName}`,
    exact: true,
  });

// Selects the done card, unless it already is, and opens its toolbar Follow up.
export async function openSelectedDoneFollowUp(card: Locator): Promise<void> {
  await selectStory(card);
  await selectedStoryAction(card.page(), "Follow up").click();
}

// The done list does not offer Follow up for this selected card.
export async function expectNoCompletedStoryFollowUp(
  card: Locator,
): Promise<void> {
  await selectStory(card);
  await expect(selectedStoryAction(card.page(), "Follow up")).toHaveCount(0);
}

// A story's Start for `workflow` in the row, reached by selecting the story:
// a Backlog story's Starts, or a Taken story's kept Start execution.
export const storyStart = (card: Locator, workflow: StoryWorkflow) =>
  rowActionOf(card, names.start(workflow));

// Presses a story's Start for `workflow`, reached as `storyStart` reaches it.
export async function pressStoryStart(card: Locator, workflow: StoryWorkflow) {
  await (await storyStart(card, workflow)).click();
}

// A story's Inspect story, and its Hide detail while the detail is open, in
// the action row once the story is selected.
export const storyInspect = (card: Locator) => rowActionOf(card, names.inspect);
export const storyHideDetail = (card: Locator) =>
  rowActionOf(card, names.hideDetail);

// A story's Inspect story, by either name it holds.
export const detailToggle = names.inspection;
export const inspectionToggle = (card: Locator) =>
  rowActionOf(card, detailToggle);
export const storyNotesControl = (card: Locator) =>
  rowActionOf(card, storyNotesNames.control);

export async function tapInspectStory(card: Locator, page?: Page) {
  await tapWhereShown(await inspectionToggle(card), page);
}

// A card's detail, opened unless it is already open.
export async function inspectedDetail(card: Locator): Promise<Locator> {
  const toggle = await inspectionToggle(card);
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute("aria-expanded")) !== "true")
    await toggle.click();
  const detail = card.getByRole("region", { name: /^Detail for / });
  await expect(detail).toBeVisible();
  return detail;
}

// Closes a card's open detail with the action row's Hide detail; the keyboard
// stays on that control, which offers Inspect story again.
export async function hideDetail(card: Locator) {
  await (await storyHideDetail(card)).click();
  await expect(await storyInspect(card)).toBeFocused();
}

// The Canonical record link to a story's published source, within `scope`.
export const canonicalRecord = (scope: Locator) =>
  scope.getByRole("link", { name: /^Canonical record/ });

// The Slice plan link to a story's published plan, within `scope`.
export const slicePlanLink = (scope: Locator) =>
  scope.getByRole("link", { name: /^Slice plan / });

// Puts the keyboard on the card's Canonical record link, in the detail opened
// for it, and returns that link.
export async function focusCanonicalRecord(card: Locator): Promise<Locator> {
  const link = canonicalRecord(await inspectedDetail(card));
  await link.focus();
  return link;
}

// Puts the pointer down on a card action where it shows, and leaves it down.
// What happens before the caller lifts it with `page.mouse.up()`, such as a
// held answer arriving or focus moving, stays the caller's to observe.
export async function pointerDownOn(action: Locator) {
  await action.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await box(action);
  await action.page().mouse.move(x + width / 2, y + height / 2);
  await action.page().mouse.down();
}

// A Start's note: part of the Start's accessible description, shown in the
// Start's tooltip.
export async function expectStartNote(
  card: Locator,
  workflow: StoryWorkflow,
  note: string,
) {
  await expect(await storyStart(card, workflow)).toHaveAccessibleDescription(
    new RegExp(note),
  );
}
