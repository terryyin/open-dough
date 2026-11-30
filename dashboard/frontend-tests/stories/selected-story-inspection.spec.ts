// The Dashboard action row's Inspect story and Notes for the selected story:
// Inspect story for a Backlog or Taken story, Notes for any published story,
// retargeted or removed with the selection.
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { storyCardIds } from "../../src/storyCardIds.ts";
import { storyNotesWaitingDescription } from "../../src/storyNote.ts";
import { storyNotesNames } from "../../test-support/storyNotesNames.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { activate, selectCard } from "../navigation/recent-stories-frame.ts";
import {
  selectedStoryActions,
  selectedStoryInspection,
  selectedStoryNotes,
  selectedStoryStart,
} from "../page-objects/storyActions.ts";
import { launchDialog } from "../launches/ad-hoc-launch-page.ts";
import {
  canonicalTexts,
  filesAt,
  referenceWork,
  supplier,
} from "../navigation/story-reference-publication.ts";

const wide = { width: 1000, height: 700 };
const phone = { width: 390, height: 700 };

const backlog = story("Prepare the installer's dry run", 7);
const taken = story("Repair the installer's update report", 59);
const completed = {
  identity: "SEED-38#card-shows-avatar",
  title: "Card shows avatar",
};
const notes = [
  makeMe.aStoryNote.withText("Check the handoff").please(),
  makeMe.aStoryNote
    .identifiedAs("34800000-0000-4000-8000-000000000002")
    .withText("Keep the report short")
    .please(),
];

async function boardWithStages(viewport = wide) {
  const record = makeMe.aDoneRecord
    .completed({
      ...completed,
      completedAt: new Date(Date.now() - 30_000).toISOString(),
    })
    .please();
  const { done, doneReads } = makeMe.aDoneCatalog.holding([record]).please();
  await mountBoardFrame(
    boardWork([backlog], { taken: [taken], done }),
    viewport,
    "stories",
    {},
    {
      done: doneReads,
      storyNotes: () =>
        Promise.resolve({
          kind: "notes",
          notes: { [taken.identity]: notes },
        }),
    },
  );
}

// Presses a row control from the keyboard, which stays on it.
async function press(control: ReturnType<typeof selectedStoryInspection>) {
  await expect.element(control).toBeVisible();
  control.element().focus();
  await userEvent.keyboard("{Enter}");
}

test("the selected Backlog story's row Inspect story opens its card's detail in view, is named Hide detail, and closes it again", async () => {
  await boardWithStages();
  await selectCard(backlog.title);
  const inspection = selectedStoryInspection();
  await expect.element(inspection).toHaveAccessibleName("Inspect story");
  await press(inspection);
  const detail = storyCard(backlog.title).getByRole("region", {
    name: /^Detail for /,
  });
  await expect.element(detail).toBeInViewport();
  await expect.element(inspection).toHaveAccessibleName("Hide detail");
  await expect.element(inspection).toHaveAttribute("aria-expanded", "true");
  await expect
    .element(inspection)
    .toHaveAttribute("aria-controls", storyCardIds(backlog.identity).detail);
  await expect.element(inspection).toHaveFocus();
  await press(inspection);
  await expect.element(detail).not.toBeInTheDocument();
  await expect.element(inspection).toHaveAccessibleName("Inspect story");
  await expect.element(inspection).toHaveFocus();
  await expect
    .element(storyCard(backlog.title))
    .toHaveClass("story-card-selected");
});

test("the selected Taken story's row Notes is named with its count and opens its notes dialog", async () => {
  await boardWithStages();
  await selectCard(taken.title);
  await expect.element(selectedStoryInspection()).toBeVisible();
  const control = selectedStoryNotes();
  await expect.element(control).toHaveAccessibleName("Notes (2)");
  await activate(control);
  const dialog = page.getByRole("dialog", { name: storyNotesNames.dialog });
  await expect.element(dialog.getByText(taken.title)).toBeVisible();
  await expect
    .element(dialog.getByText("Keep the report short", { exact: true }))
    .toBeVisible();
});

test("the selected Taken story's row Notes shows how many of its notes wait and is described by it", async () => {
  await boardWithStages();
  await selectCard(taken.title);
  const waiting = storyNotesWaitingDescription(notes.length);
  await expect
    .element(selectedStoryNotes())
    .toHaveAccessibleDescription(waiting);
  await expect
    .element(selectedStoryActions().getByText(waiting, { exact: true }))
    .toBeVisible();
});

test("the selected Recently done story's row offers Notes and no Inspect story", async () => {
  await boardWithStages();
  await selectCard(completed.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes");
  expect(selectedStoryInspection().elements()).toEqual([]);
  await activate(selectedStoryNotes());
  const dialog = page.getByRole("dialog", { name: storyNotesNames.dialog });
  await expect.element(dialog.getByText(completed.title)).toBeVisible();
});

test("Backlog, Taken and Recently done cards leave Inspect story and Notes to the row and keep their own actions", async () => {
  await boardWithStages();
  await selectCard(taken.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes (2)");
  const done = storyCard(completed.title);
  await expect
    .element(done.getByRole("button", { name: /^Review changes/ }))
    .toBeVisible();
  for (const card of [storyCard(backlog.title), storyCard(taken.title), done]) {
    for (const name of [/^Inspect story$/, /^Hide detail$/, /^Notes\b/])
      expect(card.getByRole("button", { name }).elements()).toEqual([]);
  }
});

test("the row's Inspect story and Notes retarget with the selection and leave when it clears", async () => {
  await boardWithStages();
  await selectCard(backlog.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes");
  await expect
    .element(selectedStoryInspection())
    .toHaveAttribute("aria-controls", storyCardIds(backlog.identity).detail);
  await selectCard(taken.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes (2)");
  await expect
    .element(selectedStoryInspection())
    .toHaveAttribute("aria-controls", storyCardIds(taken.identity).detail);
  await selectCard(taken.title, false);
  await expect.element(selectedStoryActions()).not.toBeInTheDocument();
});

test("on a narrow page the row's Inspect story and Notes are icons with their accessible names", async () => {
  await boardWithStages(phone);
  await selectCard(taken.title);
  for (const control of [selectedStoryInspection(), selectedStoryNotes()]) {
    await expect.element(control).toBeVisible();
    const button = control.element();
    expect(button.querySelector("svg")).not.toBeNull();
    const label = button.querySelector(".dashboard-action-label");
    expect(label && getComputedStyle(label).display).toBe("none");
  }
  await expect
    .element(selectedStoryInspection())
    .toHaveAccessibleName("Inspect story");
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes (2)");
});

test("while the selected Backlog story starts, the row's Inspect story and Notes are disabled and described by its card's startup status", async () => {
  await mountBoardFrame(
    referenceWork({ supplierTaken: false }),
    wide,
    "stories",
    { accept: () => new Promise(() => {}) },
    { detailFile: filesAt(canonicalTexts()) },
  );
  await selectCard(supplier.title);
  await activate(selectedStoryStart("execution"));
  const form = launchDialog("Start execution in Claude Code");
  await expect.element(form.start).toBeEnabled();
  await activate(form.start);
  for (const control of [selectedStoryInspection(), selectedStoryNotes()]) {
    await expect.element(control).toBeDisabled();
    await expect
      .element(control)
      .toHaveAccessibleDescription(
        /Starting execution in Claude Code… Local startup in progress; this story's actions are unavailable until it settles\.$/,
      );
  }
});
