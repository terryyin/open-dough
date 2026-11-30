import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { FollowUpFile } from "../../src/followUpRequest.ts";
import type { StoryNote, StoryNotesAnswer } from "../../src/storyNote.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";
import {
  eligibleDone,
  followUpRevision as revision,
  mountDoneFollowUps,
  openStoryFollowUp,
  otherDone,
} from "./follow-up-page.ts";
import { mountStoryStartup } from "./story-startup-page.ts";
import type { BoardFrameMachine } from "../navigation/board-frame-mount.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import {
  selectedStoryAction,
  selectedStoryActions,
  storyNotes,
} from "../page-objects/storyActions.ts";

const story = makeMe.aWorkEntry
  .with({
    identity: "SEED-826#notes",
    title: "Keep the follow-up notes",
  })
  .please();
const waiting = makeMe.aStoryNote.withText("Still waiting").please();
const sent = makeMe.aStoryNote
  .identifiedAs("34810000-0000-4000-8000-000000000202")
  .withText("Already sent")
  .savedAt("2026-11-17T00:10:00.000Z")
  .deliveredAs("2026-11-17T00:10:00.000Z")
  .please();
const answer = (...notes: StoryNote[]): StoryNotesAnswer => ({
  kind: "notes",
  notes: { [story.identity]: notes },
});

async function mountFollowUp(notes: StoryNotesAnswer, file?: FollowUpFile) {
  const opened = await openStoryFollowUp(story, {
    notes,
    ...(file === undefined ? {} : { file }),
  });
  const attach = opened.form.dialog.getByRole("checkbox", {
    name: "Attach story notes",
  });
  const details = opened.form.dialog.getByText("Waiting note details", {
    exact: true,
  });
  return { ...opened, attach, details };
}

test("waiting note details preserve the choice and only selected notes are requested by Start", async () => {
  const { launcher, form, attach, details, accept } = await mountFollowUp(
    answer(waiting, sent),
  );
  const waitingText = form.dialog.getByText(waiting.text, { exact: true });
  await expect.element(attach).toBeEnabled();
  await expect
    .element(attach)
    .toHaveAccessibleDescription("1 waiting of 2 notes");
  await expect.element(attach).not.toBeChecked();
  await expect.element(waitingText).not.toBeVisible();
  await details.click();
  await expect.element(waitingText).toBeVisible();
  await expect
    .element(form.dialog.getByText(sent.text, { exact: true }))
    .not.toBeInTheDocument();
  await expect.element(attach).not.toBeChecked();
  await attach.click();
  await details.click();
  await expect.element(waitingText).not.toBeVisible();
  await expect.element(attach).toBeChecked();
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  expect(accept).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      workflow: "ad-hoc",
      followUp: { story: { identity: story.identity, revision, notes: true } },
    }),
    false,
  );

  await launcher.click();
  await expect.element(attach).not.toBeChecked();
  await expect.element(waitingText).not.toBeVisible();
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  expect(accept).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      workflow: "ad-hoc",
      followUp: { story: { identity: story.identity, revision } },
    }),
    false,
  );

  await launcher.click();
  await attach.click();
  await form.cancel.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  expect(accept).toHaveBeenCalledTimes(2);
});

test("a line Follow up requests the selected notes with its reviewed line", async () => {
  const line: FollowUpFile = {
    path: "dashboard/src/landing.ts",
    baseline: "a".repeat(40),
    tree: "b".repeat(40),
    completion: "c".repeat(40),
    line: 1,
    side: "new",
  };
  const { form, attach, accept } = await mountFollowUp(answer(waiting), line);
  await attach.click();
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  expect(accept).toHaveBeenCalledWith(
    expect.objectContaining({
      followUp: {
        story: { identity: story.identity, revision, file: line, notes: true },
      },
    }),
    false,
  );
});

async function leavesNotesUnattached(
  read: StoryNotesAnswer,
  description: string,
) {
  const { attach, details, form, accept } = await mountFollowUp(read);
  await expect.element(attach).toHaveAccessibleDescription(description);
  await expect.element(attach).toBeDisabled();
  await expect.element(attach).not.toBeChecked();
  await expect.element(details).not.toBeInTheDocument();
  await expect.element(form.start).toBeEnabled();
  await form.start.click();
  expect(accept).toHaveBeenCalledWith(
    expect.objectContaining({
      followUp: { story: { identity: story.identity, revision } },
    }),
    false,
  );
}

test("the notes reader leaves Attach unavailable when no notes wait", async () => {
  await leavesNotesUnattached(answer(sent), "No waiting notes");
});

test("the notes reader explains why unreadable notes cannot be attached", async () => {
  await leavesNotesUnattached(
    { kind: "unreadable" },
    "The notes could not be read.",
  );
});

test("a selected Taken story's row shows its waiting notes", async () => {
  const { card, actions } = await mountStoryStartup(story, {
    taken: true,
    notes: answer(waiting),
  });
  await expect
    .element(actions.getByText("1 note waiting", { exact: true }))
    .toBeVisible();
  const notes = await storyNotes(card);
  await expect.element(notes).toHaveAccessibleName("Notes (1)");
  await expect.element(notes).toHaveAccessibleDescription("1 note waiting");
});

test("toolbar Follow up opens that story's composer and Escape returns focus to it", async () => {
  await mountDoneFollowUps({ stories: [eligibleDone] });
  await boardReading.selectStory(eligibleDone.title);
  const followUp = selectedStoryAction("Follow up");
  await followUp.click();
  const { dialog } = launchDialog();
  await expect
    .element(
      dialog.getByText(
        `Follows up ${eligibleDone.identity} — ${eligibleDone.title}`,
      ),
    )
    .toBeVisible();
  await expect.element(dialog.getByText(/^Status: Done\./)).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(followUp).toHaveFocus();
});

test("an in-flight follow-up stays with the story that started it", async () => {
  const accept = vi
    .fn<NonNullable<BoardFrameMachine["accept"]>>()
    .mockResolvedValue({ kind: "failed", explanation: "Declined." });
  const mounted = await mountDoneFollowUps({
    stories: [eligibleDone, otherDone],
    accept,
  });
  await boardReading.selectStory(eligibleDone.title);
  const followUp = selectedStoryAction("Follow up");
  await followUp.click();
  await launchDialog().instruction.fill("Stay with the first story");
  await launchDialog().start.click();
  const failed = selectedStoryActions().getByText("Launch failed: Declined.");
  await expect.element(failed).toBeVisible();

  await boardReading.selectStory(otherDone.title);
  await expect.element(failed).not.toBeInTheDocument();
  expect(document.activeElement).not.toBe(followUp.query());
  await followUp.click();
  await expect
    .element(
      launchDialog().dialog.getByText(
        `Follows up ${otherDone.identity} — ${otherDone.title}`,
      ),
    )
    .toBeVisible();
  await launchDialog().instruction.fill("Check the other story");
  await launchDialog().start.click();
  await expect.poll(() => accept.mock.calls.length).toBe(2);
  expect(accept.mock.calls[0]?.[0]).toMatchObject({
    instruction: "Stay with the first story",
    followUp: {
      story: { identity: eligibleDone.identity, revision: mounted.revision },
    },
  });
  expect(accept.mock.calls[1]?.[0]).toMatchObject({
    instruction: "Check the other story",
    followUp: { story: { identity: otherDone.identity } },
  });
  await boardReading.selectStory(eligibleDone.title);
  await expect.element(failed).toBeVisible();
});
