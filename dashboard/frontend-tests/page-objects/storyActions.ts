// Where a mounted story's actions live: its Starts in the Dashboard action
// row once the story is selected, and Inspect story (named Hide detail while
// its detail is open) and Notes on the story's card and, for the selected
// story, in the row.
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
// click() has none.
export async function clickStoryHeading(card: Locator) {
  const heading = card.getByRole("heading", { level: 3 }).first();
  await expect.element(heading).toBeVisible();
  const { left, top, width, height } = heading
    .element()
    .getBoundingClientRect();
  heading.element().dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      detail: 1,
      clientX: left + width / 2,
      clientY: top + height / 2,
    }),
  );
}

// A Taken card's kept Start stays on it. For a Backlog story, selects it by its
// card's heading unless it is selected, and returns the row's Start for
// `workflow`. Re-find it after another selection.
export async function storyStart(card: Locator, workflow: StoryWorkflow) {
  const column = card.element().closest("section.column");
  if (
    column !== null &&
    column.getAttribute("aria-labelledby") !== "column-backlog"
  )
    return startIn(card, workflow);
  if (!card.element().classList.contains("story-card-selected")) {
    await clickStoryHeading(card);
    await expect.element(card).toHaveClass("story-card-selected");
  }
  return selectedStoryStart(workflow);
}

export const storyInspect = (card: Locator) =>
  card.getByRole("button", { name: names.inspect });

export const storyHideDetail = (card: Locator) =>
  card.getByRole("button", { name: names.hideDetail });

// Inspect story, by either name it holds.
export const inspectionToggle = (card: Locator) =>
  card.getByRole("button", { name: names.inspection });

export const storyNotes = (card: Locator) =>
  card.getByRole("button", { name: storyNotesNames.control });

// The Dashboard action row, between the banner and the Board.
export const dashboardActions = () =>
  page.getByRole("navigation", { name: "Dashboard actions", exact: true });

// The Dashboard action row's group for the page's selected story.
export const selectedStoryActions = () =>
  dashboardActions().getByRole("group", { name: names.selectedStoryActions });

export const selectedStoryStart = (workflow: StoryWorkflow) =>
  startIn(selectedStoryActions(), workflow);

// The row's Inspect story for the selected story, by either name it holds.
export const selectedStoryInspection = () =>
  selectedStoryActions().getByRole("button", { name: names.inspection });

export const selectedStoryNotes = () =>
  selectedStoryActions().getByRole("button", {
    name: storyNotesNames.control,
  });
