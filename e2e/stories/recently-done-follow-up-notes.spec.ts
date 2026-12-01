// A done story's Follow up started with its waiting Story notes attached
// marks those notes sent, on the card and in Story notes. The session choices
// it sends are ./recently-done-follow-up.spec.ts.

import type { Page } from "@playwright/test";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import {
  parts,
  standaloneSessionName,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  startSessionDialog,
  startSessionField,
} from "../../dashboard/test-support/launchStoryCardPage.ts";
import {
  publishedFiles,
  repository,
} from "../../dashboard/test-support/recentlyDoneRecords.ts";
import {
  doneStoryRecords,
  quietStorySessions,
  recoverStory,
  storyNameOf,
} from "../../dashboard/test-support/support/followUpStories.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  cardStoryFollowUp,
  openSelectedDoneFollowUp,
} from "../../dashboard/test-support/storyCardControls.ts";
import { attachStoryNotes } from "../../dashboard/test-support/support/attachStoryNotesPage.ts";
import { storyNotesPage } from "../../dashboard/test-support/support/storyNotesPage.ts";
import { seedStoryNotes } from "../../dashboard/test-support/support/storyNotesStore.ts";
import { storyNoteSentToFollowUp } from "../../dashboard/src/storyNote.ts";

test.use({ projectFolders: ["open-dough"] });

const cardOf = (page: Page, title: string) =>
  parts(page).recentlyDone.getByRole("article", { name: title, exact: true });

test("starting a follow-up with attached notes marks them sent on the card and in Story notes", async ({
  afterGitHubStops,
  page,
  dashboard,
}) => {
  const now = Date.now();
  const completedAt = new Date(now - 60 * 60_000).toISOString();
  const doneAt = new Date(now - 30 * 60_000);
  const quiet = quietStorySessions(dashboard.home, recoverStory, doneAt);
  keepLaunchRecords(dashboard, quiet);
  const waiting = makeMe.aStoryNote
    .identifiedAs("34840000-0000-4000-8000-000000000001")
    .withText("Card follow-up should mark this note sent.")
    .savedAt("2026-11-17T12:00:00.000Z")
    .please();
  seedStoryNotes(dashboard.home, { [recoverStory.identity]: [waiting] });
  await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", {
        backlog: null,
        files: publishedFiles({
          doneRecords: doneStoryRecords([recoverStory], completedAt),
        }),
      })
      .please(),
    { repository, trunk: "published", afterGitHubStops },
  );
  dashboard.claudeScenario("launched");
  await page.goto("/");
  const card = cardOf(page, recoverStory.title);
  const notes = storyNotesPage(page);
  const dialog = startSessionDialog(page, "Open Dough");
  const attach = attachStoryNotes(dialog);

  await notes.expectWaiting(card, 1);
  await expect(cardStoryFollowUp(card, storyNameOf(recoverStory))).toHaveCount(
    0,
  );
  await openSelectedDoneFollowUp(card);
  await attach.expectChoice(false, 1, 1);
  await attach.select();
  const text = "Follow up with the waiting note";
  await startSessionField(dialog).fill(text);
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    card.getByRole("article", {
      name: standaloneSessionName("Ad hoc", text),
    }),
  ).toBeVisible();
  await expect(dialog).toBeHidden();

  // Notes refresh on the shared check interval; reload reads the delivered mark.
  await page.reload();
  await notes.expectWaiting(card, 0);
  await notes.expectCount(card, 1);
  await notes.open(card);
  await notes.expectNotes([waiting.text]);
  await notes.expectNoteState(0, storyNoteSentToFollowUp);
  await notes.expectEntryActions(0);
  await notes.close();
});
