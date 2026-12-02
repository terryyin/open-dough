// Inspect and Notes for the selected story: a selected Backlog or Taken
// card's own Detail disclosure, and the Dashboard action row's Notes for any
// published story, retargeted or removed with the selection.
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { storyReasonIds } from "../../src/storyReasons.ts";
import { storyNotesWaitingDescription } from "../../src/storyNote.ts";
import { storyNotesNames } from "../../test-support/storyNotesNames.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { activate, selectCard } from "../navigation/recent-stories-frame.ts";
import {
  cardDetail,
  selectedStoryActions,
  selectedStoryNotes,
  selectedStoryStart,
} from "../page-objects/storyActions.ts";
import { launchDialog } from "../launches/ad-hoc-launch-page.ts";
import { box } from "../launches/launch-layout-page.ts";
import { emulateMedia } from "../review/browser-session.ts";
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

// A card's own Detail disclosure, its Inspect.
const inspection = (title: string) => cardDetail(storyCard(title));

// Presses a control from the keyboard, which stays on it.
async function press(control: ReturnType<typeof inspection>) {
  await expect.element(control).toBeVisible();
  control.element().focus();
  await userEvent.keyboard("{Enter}");
}

test("the selected Backlog card's Detail opens its detail in view, expands, and closes it again, keeping the selection", async () => {
  await boardWithStages();
  await selectCard(backlog.title);
  const toggle = inspection(backlog.title);
  await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
  await press(toggle);
  const detail = storyCard(backlog.title).getByRole("region", {
    name: /^Detail for /,
  });
  await expect.element(detail).toBeInViewport();
  await expect.element(toggle).toHaveAttribute("aria-expanded", "true");
  await expect
    .element(toggle)
    .toHaveAttribute("aria-controls", storyReasonIds(backlog.identity).detail);
  await expect.element(toggle).toHaveFocus();
  await press(toggle);
  await expect.element(detail).not.toBeInTheDocument();
  await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
  await expect.element(toggle).toHaveFocus();
  await expect
    .element(storyCard(backlog.title))
    .toHaveClass("story-card-selected");
});

test("the selected Taken story's row Notes is named with its count and opens its notes dialog", async () => {
  await boardWithStages();
  await selectCard(taken.title);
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

test("the selected Recently done story's row offers Notes and its card offers no Detail", async () => {
  await boardWithStages();
  await selectCard(completed.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes");
  expect(inspection(completed.title).elements()).toEqual([]);
  await activate(selectedStoryNotes());
  const dialog = page.getByRole("dialog", { name: storyNotesNames.dialog });
  await expect.element(dialog.getByText(completed.title)).toBeVisible();
});

test("only the selected card offers Detail, the row offers no Inspect story, and Notes stays in the row", async () => {
  await boardWithStages();
  await selectCard(taken.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes (2)");
  await expect.element(inspection(taken.title)).toBeVisible();
  expect(inspection(backlog.title).elements()).toEqual([]);
  expect(
    selectedStoryActions()
      .getByRole("button", { name: /^(?:Inspect story|Hide detail|Detail)$/ })
      .elements(),
  ).toEqual([]);
  const done = storyCard(completed.title);
  await expect.element(done).toBeVisible();
  for (const card of [storyCard(backlog.title), storyCard(taken.title), done])
    expect(card.getByRole("button", { name: /^Notes\b/ }).elements()).toEqual(
      [],
    );
});

test("Detail follows the selection to the next card and leaves with it, as the row's Notes does", async () => {
  await boardWithStages();
  await selectCard(backlog.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes");
  await expect
    .element(inspection(backlog.title))
    .toHaveAttribute("aria-controls", storyReasonIds(backlog.identity).detail);
  await selectCard(taken.title);
  await expect.element(selectedStoryNotes()).toHaveAccessibleName("Notes (2)");
  expect(inspection(backlog.title).elements()).toEqual([]);
  await expect
    .element(inspection(taken.title))
    .toHaveAttribute("aria-controls", storyReasonIds(taken.identity).detail);
  await selectCard(taken.title, false);
  await expect.element(selectedStoryActions()).not.toBeInTheDocument();
  expect(inspection(taken.title).elements()).toEqual([]);
});

test("on a narrow page the row's Notes is an icon with its accessible name and the card's Detail reads its name", async () => {
  await boardWithStages(phone);
  await selectCard(taken.title);
  const control = selectedStoryNotes();
  await expect.element(control).toBeVisible();
  const button = control.element();
  expect(button.querySelector("svg")).not.toBeNull();
  const label = button.querySelector(".dashboard-action-label");
  expect(label && getComputedStyle(label).display).toBe("none");
  await expect.element(control).toHaveAccessibleName("Notes (2)");
  await expect.element(inspection(taken.title)).toBeVisible();
  await expect
    .element(inspection(taken.title).getByText("Detail", { exact: true }))
    .toBeVisible();
});

test("on a phone without hover the row's Notes shows its waiting note beneath it, wholly in view, describing it", async () => {
  await emulateMedia([{ name: "hover", value: "none" }]);
  await boardWithStages({ width: 375, height: 700 });
  await selectCard(taken.title);
  const control = selectedStoryNotes();
  const waiting = storyNotesWaitingDescription(notes.length);
  const note = selectedStoryActions().getByText(waiting, { exact: true });
  await expect.element(note).toBeInViewport({ ratio: 1 });
  expect(control.element().querySelector("svg")).not.toBeNull();
  expect(box(note).top).toBeGreaterThanOrEqual(box(control).bottom);
  await expect.element(control).toHaveAccessibleDescription(waiting);
});

test("while the selected Backlog story starts, its card's Detail and the row's Notes are disabled and described by its card's startup status", async () => {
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
  for (const control of [inspection(supplier.title), selectedStoryNotes()]) {
    await expect.element(control).toBeDisabled();
    await expect
      .element(control)
      .toHaveAccessibleDescription(
        /Starting execution in Claude Code… Local startup in progress; this story's actions are unavailable until it settles\.$/,
      );
  }
});
