// Where a mounted story's actions live once the story is selected: its
// Detail disclosure (Inspect, expanded while its detail is open) on its card,
// and the rest in the Dashboard action row's Selected story actions, such as
// its Starts, Notes, Open terminal and Follow up.
import { expect } from "vitest";
import { page, type Locator } from "vitest/browser";
import {
  storyActionNames as names,
  type StoryWorkflow,
} from "../../test-support/storyActionNames.ts";
import { storyNotesNames } from "../../test-support/storyNotesNames.ts";

// A Start for `workflow` among `actions`, such as a mounted row group.
export const startIn = (actions: Locator, workflow: StoryWorkflow) =>
  actions.getByRole("button", { name: names.start(workflow) });

// Clicks a card's heading where it shows, as a pointer does: the card tells
// its empty area from its controls by the click's point, and an element's own
// click() has none. The press comes first, as the developer's own move that
// ends an earlier reveal's keeping of its destination in view.
export async function clickStoryHeading(card: Locator) {
  const heading = card.getByRole("heading", { level: 3 }).first();
  await expect.element(heading).toBeVisible();
  const target = heading.element();
  const { left, top, width, height } = target.getBoundingClientRect();
  const at = {
    bubbles: true,
    cancelable: true,
    clientX: left + width / 2,
    clientY: top + height / 2,
  };
  target.dispatchEvent(new PointerEvent("pointerdown", at));
  target.dispatchEvent(new PointerEvent("pointerup", at));
  target.dispatchEvent(new MouseEvent("click", { ...at, detail: 1 }));
}

// Selects the card's story by its heading unless it is selected, and returns
// the row's Start for `workflow`: a Backlog story's Start, or a Taken story's
// kept Start execution. Re-find it after another selection.
export const storyStart = (card: Locator, workflow: StoryWorkflow) =>
  cardStoryAction(card, names.start(workflow));

// Selects the card's story by its heading unless it is selected.
export async function selectStory(card: Locator) {
  await expect.element(card).toBeInTheDocument();
  if (card.element().classList.contains("story-card-selected")) return;
  await clickStoryHeading(card);
  await expect.element(card).toHaveClass("story-card-selected");
}

// The row's action named `name` for the card's story, once it is selected.
// Re-find it after another selection.
async function cardStoryAction(card: Locator, name: string | RegExp) {
  await selectStory(card);
  return selectedStoryActions().getByRole("button", { name });
}

// The card's Detail disclosure, collapsed or expanded as asked, or in either
// state; only the selected card offers it.
export const cardDetail = (card: Locator, expanded?: boolean) =>
  card.getByRole("button", {
    name: names.inspect,
    exact: true,
    ...(expanded === undefined ? {} : { expanded }),
  });

// Selects the card's story unless it is selected, and returns its Detail.
async function cardDetailToggle(card: Locator, expanded?: boolean) {
  await selectStory(card);
  return cardDetail(card, expanded);
}

export const storyInspect = (card: Locator) => cardDetailToggle(card, false);

export const storyHideDetail = (card: Locator) => cardDetailToggle(card, true);

// Detail, in either state.
export const inspectionToggle = (card: Locator) => cardDetailToggle(card);

export const storyNotes = (card: Locator) =>
  cardStoryAction(card, storyNotesNames.control);

// The Dashboard action row, between the banner and the Board.
export const dashboardActions = () =>
  page.getByRole("navigation", { name: "Dashboard actions", exact: true });

// The Dashboard action row's group for the page's selected story.
export const selectedStoryActions = () =>
  dashboardActions().getByRole("group", {
    name: names.selectedStoryActions,
    exact: true,
  });

// The row's action named `name` for the selected story, such as Open
// terminal or Follow up.
export const selectedStoryAction = (name: string) =>
  selectedStoryActions().getByRole("button", { name, exact: true });

// The row's link named `name` for the selected story, such as the one that
// opens its hosted session.
export const selectedStoryLink = (name: string) =>
  selectedStoryActions().getByRole("link", { name, exact: true });

export const selectedStoryStart = (workflow: StoryWorkflow) =>
  startIn(selectedStoryActions(), workflow);

export const selectedStoryNotes = () =>
  selectedStoryActions().getByRole("button", {
    name: storyNotesNames.control,
  });
