// A draft on its way to a session: submitted by Save, answered with a
// conflict, then handed over, with the attempts the machine answers for it.
import { expect, vi } from "vitest";
import { page, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import { unanswered } from "../../test-support/support/waitUntil.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { readsWhole, zoomedViewport } from "./board-accessibility.ts";
import type { BoardLaunching } from "./board-launching.ts";
import { story } from "./board-work.ts";
import {
  a,
  b,
  backlog,
  c,
  cancel,
  conflict,
  draftWithBFirst,
  heldPublication,
  narrow,
  resolve,
  save,
  saving,
  work,
} from "./backlog-editing.ts";

export const starting = page.getByText("Edited · Starting session…", {
  exact: true,
});

type Reads = Omit<BoardLaunching, "accept">;

export async function submittedDraft(reads: Reads = {}) {
  const { publish, answer } = heldPublication();
  const accept = vi
    .fn<LaunchAttemptSource["accept"]>()
    .mockImplementation(unanswered);
  const read = vi.fn<PublishedObservationReadSource["readSnapshot"]>();
  const { supply, move, answerMachine } = await draftWithBFirst({
    publish,
    readSnapshot: read,
    launching: { accept, ...reads },
  });
  await expect.element(resolve).not.toBeInTheDocument();
  await activateButton(save);
  await expect.element(saving).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
  return { accept, answer, answerMachine, read, supply, move };
}

export async function conflictedDraft(reads?: Reads) {
  const draft = await submittedDraft(reads);
  draft.answer(conflict);
  await expect.element(resolve).toBeEnabled();
  return draft;
}

export const task = story("Resolve backlog reorder conflict", 900);
export const settledAt = "2026-01-01T00:01:00.000Z";

// The conflict's accepted attempt, which has published nothing.
export const asked = (host: "claude" | "codex" = "claude") =>
  makeMe.anAcceptedAttempt.requesting(
    makeMe.aLaunchRequest
      .adHoc({ host })
      .resolvingReorderConflict({
        baseRevision: work.revision,
        identities: [b.identity, a.identity, c.identity],
        incoming: conflict.incoming,
      })
      .please(),
  );
export const withTask = (attempt = asked()) =>
  attempt.published("e".repeat(40), task.identity);
type Attempt = ReturnType<typeof asked>;
export const running = (attempt: Attempt) =>
  makeMe.anAttemptObservation
    .of(attempt.please())
    .owned(true)
    .running(true)
    .please();
// No server runs it any more.
export const stopped = (attempt: Attempt) =>
  makeMe.anAttemptObservation
    .of(attempt.please())
    .owned(false)
    .running(false)
    .please();
export const ended = (attempt: Attempt) =>
  stopped(attempt.settledAt(settledAt));
export const answering = (attempt: ReturnType<typeof running>) =>
  makeMe.aMachineAnswer.answeringAttempts(attempt);

// The conflict's launch is accepted and has published nothing yet.
export async function handedOver(reads?: Reads) {
  const draft = await conflictedDraft(reads);
  draft.accept.mockResolvedValue({
    kind: "accepted",
    attempt: running(asked()),
  });
  await activateButton(resolve);
  await expect.element(starting).toBeVisible();
  draft.answerMachine(answering(running(asked())).please());
  await expect.element(starting).toBeVisible();
  return draft;
}

export async function editEnded() {
  await expect.element(save).not.toBeInTheDocument();
  await expect.element(cancel).not.toBeInTheDocument();
  await expect.element(resolve).not.toBeInTheDocument();
  await expect.element(page.getByText(/^Edited/)).not.toBeInTheDocument();
}

export async function readWholeAboveStories(status: Locator) {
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
