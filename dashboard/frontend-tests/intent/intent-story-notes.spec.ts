import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { storyReviewIds } from "../../../Distribution/tests/support/storyReviewCompletedTestData.mjs";
import type { PageReads } from "../../src/pageReads.tsx";
import { storyNotesNames as names } from "../../test-support/storyNotesNames.ts";
import { selectedStoryNotes } from "../page-objects/storyActions.ts";
import { printedDiff } from "../review/styledDiffCases.ts";
import { intentBrowser } from "./intent-browser-page.ts";
import {
  openStoryChanges,
  productPath,
} from "./intent-story-changes-fixtures.ts";
import { intentStoryCompare } from "./intent-story-compare-page.ts";
import { notesKept } from "./intent-story-notes-fixture.ts";
import {
  expectComposerNames,
  notesDialog,
  purpose,
  savedNote,
  saveNote,
} from "./intent-story-notes-page.ts";

const identity = "SEED-A#a";
const deepPath = "dashboard/tests/boundary/deep/long.spec.ts";
const deepFile = `Added ${deepPath}`;
const outsideFile = `Modified ${productPath}`;
const longFile = [...Array<unknown>(120).keys()].map(
  (index) => `long ${index + 1}`,
);
const outsideBaseline = "previous app";
const outsideLine = "app change";

async function openChangesWithNotes(
  storyNotes: PageReads["storyNotes"],
  title = "Story A",
) {
  const review = makeMe.aStoryReview
    .adding(deepPath, longFile.length)
    .modifying(productPath)
    .please();
  await openStoryChanges({
    title,
    storyNotes,
    review: () => Promise.resolve(review),
    fileDiff: ({ path }) =>
      Promise.resolve(
        path === productPath
          ? {
              kind: "diff",
              printed: printedDiff(productPath, [
                "@@ -1 +1 @@",
                `-${outsideBaseline}`,
                `+${outsideLine}`,
              ]),
            }
          : makeMe.aReviewedFileDiff.adding(deepPath, ...longFile).please(),
      ),
    fileText: ({ path }) =>
      Promise.resolve(
        path === productPath
          ? {
              kind: "text",
              baseline: `${outsideBaseline}\n`,
              tree: `${outsideLine}\n`,
            }
          : { kind: "text", baseline: "", tree: `${longFile.join("\n")}\n` },
      ),
  });
  const story = intentStoryCompare();
  await story.browseFiles();
  return story;
}

async function startLineNote(line: number, context: readonly string[]) {
  await purpose
    .getByRole("button", { name: `New line ${line}`, exact: true })
    .click();
  await page
    .getByRole("menu", { name: `New line ${line}`, exact: true })
    .getByRole("menuitem", { name: names.add, exact: true })
    .click();
  await expectComposerNames(context);
}

const workspaceComparison = {
  name: "All changes",
  baseline: storyReviewIds.baseline,
  tree: storyReviewIds.tree,
};

test("a line note from Intent Changes records the Intent view", async () => {
  const notes = notesKept();
  const story = await openChangesWithNotes(notes.source);
  await story.file(deepFile).click();
  await expect.poll(story.diffName).toBe(deepFile);
  await startLineNote(13, ["Intent → Changes", "Line 13 · new"]);
  await saveNote("Intent observation");
  expect(notes.changes()).toEqual([
    {
      action: "add",
      identity,
      text: "Intent observation",
      context: {
        view: "Intent → Changes",
        path: deepPath,
        comparison: workspaceComparison,
        line: { number: 13, side: "new", text: "long 13" },
      },
    },
  ]);
});

test("a note saved from Intent → Changed tests still reads its view", async () => {
  const note = makeMe.aStoryNote
    .withText("Older observation")
    .withContext({
      view: "Intent → Changed tests",
      path: productPath,
      comparison: { name: "Story branch", baseline: "abc", tree: "def" },
    })
    .please();
  await openChangesWithNotes(() =>
    Promise.resolve({
      kind: "notes",
      notes: { [identity]: [note] },
    }),
  );
  expect(await savedNote("Older observation")).toContain(
    "Intent → Changed tests",
  );
});

test("a line note can start from the diff of a file outside Intent locations", async () => {
  const notes = notesKept();
  const story = await openChangesWithNotes(notes.source);
  await story.file(outsideFile).click();
  await expect.poll(story.diffName).toBe(outsideFile);
  await startLineNote(1, ["Intent → Changes", productPath, "Line 1 · new"]);
  await saveNote("Outside Intent locations");
  expect(notes.changes()).toEqual([
    {
      action: "add",
      identity,
      text: "Outside Intent locations",
      context: {
        view: "Intent → Changes",
        path: productPath,
        comparison: workspaceComparison,
        line: { number: 1, side: "new", text: outsideLine },
      },
    },
  ]);
});

test("Notes from Intent keeps the selected file's reading and returns focus", async () => {
  const story = await openChangesWithNotes(notesKept().source);
  const file = story.file(deepFile);
  await file.click();
  await expect.poll(story.diffName).toBe(deepFile);
  await expect
    .element(purpose.getByLabelText("New line 120", { exact: true }))
    .toBeVisible();
  await expect.poll(story.diffContextReading).toBe("false");
  const browser = intentBrowser();
  const offset = await browser.scrollHalfway();
  expect(offset).toBeGreaterThan(0);

  const opener = selectedStoryNotes();
  (opener.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect
    .element(notesDialog.getByText("Story A", { exact: true }))
    .toBeVisible();
  await expect
    .element(notesDialog.getByText(identity, { exact: true }))
    .toBeVisible();
  await notesDialog
    .getByRole("button", { name: names.close, exact: true })
    .click();
  await expect.element(notesDialog).not.toBeInTheDocument();
  await expect.element(opener).toHaveFocus();
  await expect.element(file).toHaveAttribute("aria-pressed", "true");
  await expect.poll(story.diffName).toBe(deepFile);
  await browser.isScrolledTo(offset);
});
