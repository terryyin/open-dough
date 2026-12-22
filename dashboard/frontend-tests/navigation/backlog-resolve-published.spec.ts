// A conflicted edit handed to a session ends once its task is published.
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { activateButton } from "../page-objects/activateButton.ts";
import { activate } from "./recent-stories-frame.ts";
import {
  a,
  b,
  c,
  work,
  cancel,
  conflict,
  other,
  taken,
  edited,
  incoming,
  laterBoard,
  priorities,
  reorderB,
  resolve,
  save,
} from "./backlog-editing.ts";
import { storyCard } from "./board-reading-page.ts";
import { story } from "./board-work.ts";
import { conflictedDraft, starting } from "./backlog-handing-over.ts";

const task = story("Resolve backlog reorder conflict", 900);
const taskRevision = "e".repeat(40);
const boardWithTask = laterBoard("e", [a, c, b], [task]);
const settledAt = "2026-01-01T00:01:00.000Z";
const session = { host: "claude", sessionId: "resolver" } as const;
const notStarted = {
  kind: "failed",
  reason: "start-refused",
  explanation: "The native launcher refused this start.",
} as const;

const asked = () =>
  makeMe.anAcceptedAttempt.requesting(
    makeMe.aLaunchRequest
      .adHoc()
      .resolvingReorderConflict({
        baseRevision: work.revision,
        identities: [b.identity, a.identity, c.identity],
        incoming: conflict.incoming,
      })
      .please(),
  );
const withTask = () => asked().published(taskRevision, task.identity);
const running = (attempt: ReturnType<typeof asked>) =>
  makeMe.anAttemptObservation
    .of(attempt.please())
    .owned(true)
    .running(true)
    .please();
const ended = (attempt: ReturnType<typeof asked>) =>
  makeMe.anAttemptObservation
    .of(attempt.settledAt(settledAt).please())
    .owned(false)
    .running(false)
    .please();
const answering = (attempt: ReturnType<typeof running>) =>
  makeMe.aMachineAnswer.answeringAttempts(attempt);
const listed = makeMe.aLaunchRecord
  .adHoc({ title: task.title })
  .inClaudeSession({ sessionId: session.sessionId })
  .please();

// The conflict's launch is accepted and has published nothing yet.
async function handedOver(readAfresh?: () => void) {
  const draft = await conflictedDraft(readAfresh);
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

async function editEnded() {
  await expect.element(save).not.toBeInTheDocument();
  await expect.element(cancel).not.toBeInTheDocument();
  await expect.element(resolve).not.toBeInTheDocument();
  await expect.element(page.getByText(/^Edited/)).not.toBeInTheDocument();
}

for (const [when, answer] of [
  ["while its session is still starting", answering(running(withTask()))],
  ["with its session", answering(ended(withTask().launched(session)))],
  [
    "in the read that also lists its session",
    answering(ended(withTask().launched(session))).observingOpen(listed),
  ],
  [
    "although its session did not start",
    answering(ended(withTask().ended(notStarted))),
  ],
] as const) {
  test(`the edit ends once the task is published ${when}`, async () => {
    const { answerMachine, supply } = await handedOver();
    answerMachine(answer.please());
    await editEnded();
    supply([boardWithTask, other]);
    await priorities("A", "C", "B");
    await expect
      .element(taken.getByRole("article", { name: task.title, exact: true }))
      .toBeVisible();
    await expect.element(reorderB).toBeEnabled();
  });
}

for (const [how, attempt] of [
  ["is still running", running(withTask())],
  ["launched", ended(withTask().launched(session))],
  ["failed to start its session", ended(withTask().ended(notStarted))],
] as const) {
  test(`an accepting answer whose task is already published ends the edit when it ${how}`, async () => {
    const { accept } = await conflictedDraft();
    accept.mockResolvedValue({ kind: "accepted", attempt });
    await activateButton(resolve);
    await editEnded();
    await priorities("A", "B", "C");
  });
}

test("a task whose session did not start stays in Taken without a session", async () => {
  const { answerMachine, supply } = await handedOver();
  answerMachine(answering(ended(withTask().ended(notStarted))).please());
  supply([boardWithTask, other]);
  await expect
    .element(
      storyCard(task.title).getByText("No session here", { exact: true }),
    )
    .toBeVisible();
});

test("the published task asks once for the newest Backlog, before the session has started", async () => {
  const readAfresh = vi.fn();
  const { answerMachine, supply } = await handedOver(readAfresh);
  expect(readAfresh).not.toHaveBeenCalled();
  answerMachine(answering(running(withTask())).please());
  await expect.poll(() => readAfresh).toHaveBeenCalledTimes(1);
  answerMachine(answering(running(withTask())).please());
  supply([boardWithTask, other]);
  await priorities("A", "C", "B");
  expect(readAfresh).toHaveBeenCalledTimes(1);
});

test("a repeat of a task the page had not read asks for the newest Backlog", async () => {
  const readAfresh = vi.fn();
  const { accept } = await conflictedDraft(readAfresh);
  accept.mockResolvedValue({
    kind: "accepted",
    attempt: ended(withTask().launched(session).reconciledAt(settledAt)),
  });
  await activateButton(resolve);
  await editEnded();
  expect(readAfresh).toHaveBeenCalledTimes(1);
});

test("an edit begun after the hand-over ended the last one is kept as the launch settles", async () => {
  const { answerMachine, move, supply } = await handedOver();
  answerMachine(answering(running(withTask())).please());
  await editEnded();
  // The same order again, before and after the Board shows the task.
  move(1, 0);
  await priorities("B", "A", "C");
  await expect.element(edited).toBeVisible();
  answerMachine(
    answering(ended(withTask().launched(session)))
      .observingOpen(listed)
      .please(),
  );
  supply([boardWithTask, other]);
  await expect.element(incoming).toBeVisible();
  await expect.element(cancel).toBeEnabled();
  await priorities("B", "A", "C");
});

test("another project's edit is kept, and the handed over one is gone on return", async () => {
  const x = story("X", 4);
  const y = story("Y", 5);
  const { answerMachine, move, supply } = await handedOver();
  supply([work, { ...other, backlog: [x, y] }]);
  await activate(page.getByRole("radio", { name: "Other" }));
  await priorities("X", "Y");
  move(1, 0);
  await priorities("Y", "X");
  answerMachine(answering(running(withTask())).please());
  answerMachine(
    answering(ended(withTask().launched(session)))
      .observingOpen(listed)
      .please(),
  );
  await expect.element(edited).toBeVisible();
  await priorities("Y", "X");
  await activate(page.getByRole("radio", { name: "Open Dough" }));
  await priorities("A", "B", "C");
  await editEnded();
});
