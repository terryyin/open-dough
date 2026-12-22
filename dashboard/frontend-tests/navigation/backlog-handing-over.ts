// A draft on its way to a session: submitted by Save, then answered with a
// conflict.
import { expect, vi } from "vitest";
import { page } from "vitest/browser";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { unanswered } from "../../test-support/support/waitUntil.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import {
  conflict,
  draftWithBFirst,
  heldPublication,
  resolve,
  save,
  saving,
} from "./backlog-editing.ts";

export const starting = page.getByText("Edited · Starting session…", {
  exact: true,
});

export async function submittedDraft(readAfresh?: () => void) {
  const { publish, answer } = heldPublication();
  const accept = vi
    .fn<LaunchAttemptSource["accept"]>()
    .mockImplementation(unanswered);
  const read = vi.fn<PublishedObservationReadSource["readSnapshot"]>();
  const { supply, move, answerMachine } = await draftWithBFirst({
    publish,
    readSnapshot: read,
    launching: { accept, ...(readAfresh && { readAfresh }) },
  });
  await expect.element(resolve).not.toBeInTheDocument();
  await activateButton(save);
  await expect.element(saving).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
  return { accept, answer, answerMachine, read, supply, move };
}

export async function conflictedDraft(readAfresh?: () => void) {
  const draft = await submittedDraft(readAfresh);
  draft.answer(conflict);
  await expect.element(resolve).toBeEnabled();
  return draft;
}
