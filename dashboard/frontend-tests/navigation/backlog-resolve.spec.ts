import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { PublishedSnapshot } from "../../src/authenticatedRead.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { unanswered } from "../../test-support/support/waitUntil.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { readsWhole, zoomedViewport } from "./board-accessibility.ts";
import {
  a,
  b,
  c,
  work,
  backlog,
  cancel,
  conflict,
  draftWithBFirst,
  edited,
  heldPublication,
  incoming,
  laterBoard,
  narrow,
  priorities,
  queueText,
  reorderB,
  resolve,
  save,
  saving,
} from "./backlog-editing.ts";

const originOrder = laterBoard("c", [a, c, b]);
const uncertain = { status: "uncertain", message: "Unconfirmed." } as const;
const failed = { status: "failed", message: "Check the branch." } as const;
const starting = page.getByText("Edited · Starting session…", { exact: true });
const checking = page.getByText("Edited · Checking origin…", { exact: true });

async function submittedDraft() {
  const { publish, answer } = heldPublication();
  const accept = vi
    .fn<LaunchAttemptSource["accept"]>()
    .mockImplementation(unanswered);
  const read = vi.fn<PublishedObservationReadSource["readSnapshot"]>();
  const { supply, move } = await draftWithBFirst(publish, read, accept);
  await expect.element(resolve).not.toBeInTheDocument();
  await activateButton(save);
  await expect.element(saving).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
  return { accept, answer, read, supply, move };
}

async function conflictedDraft() {
  const draft = await submittedDraft();
  draft.answer(conflict);
  await expect.element(resolve).toBeEnabled();
  return draft;
}

test("a conflicted Save offers the session beside Save and Cancel, also over incoming changes", async () => {
  const { supply } = await conflictedDraft();
  await expect.element(save).toBeEnabled();
  await expect.element(cancel).toBeEnabled();
  expect(resolve.element().parentElement).toBe(save.element().parentElement);
  expect(resolve.element().parentElement).toBe(cancel.element().parentElement);
  supply([originOrder]);
  await expect.element(page.getByText(/Incoming changes/)).toBeVisible();
  await expect.element(resolve).toBeEnabled();
});

test("a conflict found by the check after a lost answer hands over the origin revision it read", async () => {
  const { accept, answer, read } = await submittedDraft();
  const revision = "d".repeat(40);
  read.mockResolvedValue({ revision, backlog: queueText(a, c, b) });
  answer(uncertain);
  await activateButton(resolve);
  await expect.element(starting).toBeVisible();
  expect(accept.mock.calls[0]?.[0]).toMatchObject({
    reorderConflict: { incoming: revision },
  });
});

test("a failed Save offers no session", async () => {
  const { answer } = await submittedDraft();
  answer(failed);
  await expect.element(page.getByText(/Check the branch/)).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
});

test("a Save being checked or left unconfirmed offers no session", async () => {
  const { answer, read } = await submittedDraft();
  let checked!: (snapshot: PublishedSnapshot) => void;
  read.mockReturnValue(
    new Promise((settle) => {
      checked = settle;
    }),
  );
  answer(uncertain);
  await expect.element(checking).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
  checked({
    revision: work.revision,
    backlog: work.backlogText,
    unrecorded: true,
  });
  await expect.element(page.getByText(/Save unconfirmed/)).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
});

test("a draft with only incoming changes offers no session", async () => {
  const { supply } = await draftWithBFirst();
  supply([originOrder]);
  await expect.element(incoming).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
});

test("a move after the conflict is a new draft and offers no session", async () => {
  const { move } = await conflictedDraft();
  move(2, 1);
  await priorities("B", "C", "A");
  await expect.element(edited).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
});

test("activating it twice asks for one session with the conflict and holds the edit", async () => {
  const { accept, move, supply } = await conflictedDraft();
  supply([originOrder]);
  await expect.element(page.getByText(/Incoming changes/)).toBeVisible();
  const button = resolve.element() as HTMLButtonElement;
  button.click();
  button.click();
  await expect.element(starting).toBeVisible();
  for (const control of [save, cancel, resolve, reorderB])
    await expect.element(control).toBeDisabled();
  move(2, 1);
  await priorities("B", "A", "C");
  expect(accept).toHaveBeenCalledExactlyOnceWith(
    {
      source: work.source.id,
      workflow: "ad-hoc",
      host: "claude",
      effort: "medium",
      reorderConflict: {
        baseRevision: work.revision,
        identities: [b.identity, a.identity, c.identity],
        incoming: conflict.incoming,
      },
    },
    false,
  );
});

async function readWholeAboveStories(status: typeof starting) {
  for (const size of [narrow, zoomedViewport]) {
    await page.viewport(size.width, size.height);
    expect(readsWhole(status.element())).toBe(true);
    for (const part of [status, resolve, save, cancel]) {
      const box = part.element().getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(size.width);
      expect(box.bottom).toBeLessThanOrEqual(
        backlog.element().getBoundingClientRect().top,
      );
    }
  }
}

test("the offered session reads whole above stories on small screens", async () => {
  await conflictedDraft();
  await readWholeAboveStories(page.getByText(`Edited · ${conflict.message}`));
});

test("the starting line and its controls read whole above stories on small screens", async () => {
  await conflictedDraft();
  await activateButton(resolve);
  await expect.element(starting).toBeVisible();
  await readWholeAboveStories(starting);
});
