// What a card offers: its launch actions in its launch group, and in its
// inspection group Inspect story and Notes. Inspect story opens its detail
// from the snapshot already read and is named Hide detail while that detail
// is open. Each card's detail opens on its own, and several can be open at
// once.

import { expect, type Locator, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { box } from "./partArrangement.ts";
import { tapWhereShown } from "./pageLayout.ts";
import {
  storyActionNames as names,
  type StoryWorkflow,
} from "./storyActionNames.ts";
import { storyNotesNames } from "./storyNotesNames.ts";
import { storyReviewNames } from "./storyReviewNames.ts";

// A Story card in `region` (the Board or one of its columns), by its title.
export const storyCard = (region: Locator, title: string) =>
  region.getByRole("article", { name: title, exact: true });

// The launch actions every Backlog card offers, in the order it offers them.
export const storyCardLaunchActions = (
  ["execution", "refinement"] as const
).map(names.start);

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

// A story's Start for `workflow`. A Backlog story's Starts are the Dashboard
// action row's, reached by selecting the story; a Taken story's kept Start
// stays on its card.
export async function storyStart(card: Locator, workflow: StoryWorkflow) {
  const name = names.start(workflow);
  const { backlog, dashboardActions } = parts(card.page());
  if ((await card.and(backlog.getByRole("article")).count()) === 0)
    return card.getByRole("button", { name });
  await selectStory(card);
  return dashboardActions
    .getByRole("group", { name: names.selectedStoryActions })
    .getByRole("button", { name });
}

// Presses a story's Start for `workflow`, reached as `storyStart` reaches it.
export async function pressStoryStart(card: Locator, workflow: StoryWorkflow) {
  await (await storyStart(card, workflow)).click();
}

// A story's Inspect story, and its Hide detail while the detail is open.
export const storyInspect = (card: Locator) =>
  card.getByRole("button", { name: names.inspect });
export const storyHideDetail = (card: Locator) =>
  card.getByRole("button", { name: names.hideDetail });

// A card's Inspect story, by either name it holds.
export const detailToggle = names.inspection;
export const inspectionToggle = (card: Locator) =>
  card.getByRole("button", { name: detailToggle });
export const storyNotesControl = (card: Locator) =>
  card.getByRole("button", { name: storyNotesNames.control });

export const storyFollowUpSelector =
  '.story-card-frame > button[aria-haspopup="dialog"][aria-label^="Follow up "]';
export const storyFollowUp = (scope: Locator) =>
  scope.locator(storyFollowUpSelector);

export async function tapInspectStory(card: Locator, page?: Page) {
  await tapWhereShown(inspectionToggle(card), page);
}

// The card's Review changes action; pressing and waiting stay with its caller.
export const reviewChanges = (card: Locator) =>
  card.getByRole("button", { name: storyReviewNames.cardAction });

// A card's detail, opened unless it is already open.
export async function inspectedDetail(card: Locator): Promise<Locator> {
  const toggle = inspectionToggle(card);
  await expect(toggle).toBeVisible();
  if ((await toggle.textContent()) === names.inspect) await toggle.click();
  const detail = card.getByRole("region", { name: /^Detail for / });
  await expect(detail).toBeVisible();
  return detail;
}

// Closes a card's open detail; the card then offers Inspect story again.
export async function hideDetail(card: Locator) {
  await storyHideDetail(card).click();
  await expect(storyInspect(card)).toBeVisible();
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

// A card's launch group (its Starts) and its inspection group (Inspect story
// and Notes, plus Review changes when offered).
export const launchGroup = (card: Locator) =>
  card.getByRole("group", { name: "Launch actions" });
export const inspectionGroup = (card: Locator) =>
  card.getByRole("group", { name: "Inspection actions" });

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
