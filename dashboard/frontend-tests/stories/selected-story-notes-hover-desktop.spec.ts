// On a narrow page with hover, the selected story's row Notes keeps its
// waiting note in its tooltip, shown on hover, while the note describes it.
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { storyNotesWaitingDescription } from "../../src/storyNote.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { selectCard } from "../navigation/recent-stories-frame.ts";
import {
  selectedStoryActions,
  selectedStoryNotes,
} from "../page-objects/storyActions.ts";

test("on a narrow page with hover the row's Notes shows its waiting note only while hovered, described by it", async () => {
  const taken = story("Repair the installer's update report", 59);
  const note = makeMe.aStoryNote.withText("Check the handoff").please();
  await mountBoardFrame(
    boardWork([], { taken: [taken] }),
    { width: 375, height: 700 },
    "stories",
    {},
    {
      storyNotes: () =>
        Promise.resolve({
          kind: "notes",
          notes: { [taken.identity]: [note] },
        }),
    },
  );
  expect(matchMedia("(hover: hover)").matches).toBe(true);
  await selectCard(taken.title);
  const control = selectedStoryNotes();
  const waiting = storyNotesWaitingDescription(1);
  const shown = selectedStoryActions().getByText(waiting, { exact: true });
  await expect.element(control).toHaveAccessibleDescription(waiting);
  await expect.element(shown).not.toBeVisible();

  await userEvent.hover(control);
  await expect.element(shown).toBeVisible();
  await expect.element(control).toHaveAccessibleDescription(waiting);
});
