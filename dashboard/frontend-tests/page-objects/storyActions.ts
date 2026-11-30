// Where a mounted story's actions live: its Starts, Inspect story (named Hide
// detail while its detail is open) and Notes, reached from the story's card,
// and the selected story's actions in the Dashboard action row.
import { page, type Locator } from "vitest/browser";
import {
  storyActionNames as names,
  type StoryWorkflow,
} from "../../test-support/storyActionNames.ts";
import { storyNotesNames } from "../../test-support/storyNotesNames.ts";

export const storyStart = (card: Locator, workflow: StoryWorkflow) =>
  card.getByRole("button", { name: names.start(workflow) });

export const storyInspect = (card: Locator) =>
  card.getByRole("button", { name: names.inspect });

export const storyHideDetail = (card: Locator) =>
  card.getByRole("button", { name: names.hideDetail });

// Inspect story, by either name it holds.
export const inspectionToggle = (card: Locator) =>
  card.getByRole("button", { name: names.inspection });

export const storyNotes = (card: Locator) =>
  card.getByRole("button", { name: storyNotesNames.control });

// The Dashboard action row's group for the page's selected story.
export const selectedStoryActions = () =>
  page
    .getByRole("navigation", { name: "Dashboard actions", exact: true })
    .getByRole("group", { name: names.selectedStoryActions });

export const selectedStoryStart = (workflow: StoryWorkflow) =>
  storyStart(selectedStoryActions(), workflow);
