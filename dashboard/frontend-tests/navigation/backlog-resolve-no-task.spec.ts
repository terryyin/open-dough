// A conflicted edit handed to a session stays while no task is known to be
// published for it: given back with the reason when there is none, and held,
// but for Cancel, while there may be one.
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { AcceptanceAnswer } from "../../src/agentLaunchClient.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import {
  cancel,
  conflict,
  priorities,
  reorderB,
  resolve,
  save,
  taken,
} from "./backlog-editing.ts";
import {
  answering,
  asked,
  conflictedDraft,
  editEnded,
  ended,
  handedOver,
  readWholeAboveStories,
  running,
  starting,
  stopped,
  task,
  withTask,
} from "./backlog-handing-over.ts";

const refused = {
  kind: "failed",
  explanation:
    "The execution checkout ~/git/open-dough was not found on this machine. Nothing was launched.",
} as const;
const unreachable = {
  kind: "failed",
  reason: "refused",
  explanation: "Origin could not be reached, so nothing was published.",
} as const;
const unreadable = {
  kind: "failed",
  reason: "refused",
  explanation: "Story admission could not be read. Continue to recover it.",
} as const;
const lost = {
  kind: "uncertain",
  unacknowledged: true,
  explanation: "The local dashboard server could not be reached.",
} as const satisfies AcceptanceAnswer;

const status = (text: string) =>
  page.getByText(`Edited · ${text}`, { exact: true });
const maybeCreated = status(
  "A task may or may not have been created. See Startup recovery.",
);
const failedFor = (explanation: string) =>
  status(`${conflict.message} · Launch failed: ${explanation}`);
const notAccepted = failedFor(
  "The answer to this start was lost, and this machine shows no such start. Try again.",
);
const nothingListed = makeMe.aMachineAnswer.please();
const withoutTask = (explanation: string = unreachable.explanation) =>
  ended(asked().ended({ ...unreachable, explanation }));
const unknown = () => ended(asked().publicationUnknown().ended(unreadable));

async function givenBack(reason: ReturnType<typeof status>) {
  await expect.element(reason).toBeVisible();
  for (const control of [save, cancel, resolve, reorderB])
    await expect.element(control).toBeEnabled();
  await priorities("B", "A", "C");
  await expect
    .element(taken.getByRole("article", { name: task.title }))
    .not.toBeInTheDocument();
}

async function heldForItsTask() {
  await expect.element(maybeCreated).toBeVisible();
  for (const control of [save, resolve, reorderB])
    await expect.element(control).toBeDisabled();
  await expect.element(cancel).toBeEnabled();
  await priorities("B", "A", "C");
}

async function lostHandOver(reads?: Parameters<typeof conflictedDraft>[0]) {
  const draft = await conflictedDraft(reads);
  draft.accept.mockResolvedValue(lost);
  await activateButton(resolve);
  await heldForItsTask();
  return draft;
}

test("a refused launch gives the edit back with the reason and can be asked again", async () => {
  const { accept } = await conflictedDraft();
  accept.mockResolvedValueOnce(refused);
  await activateButton(resolve);
  await givenBack(failedFor(refused.explanation));
  await activateButton(resolve);
  await expect.element(starting).toBeVisible();
  expect(accept).toHaveBeenCalledTimes(2);
  expect(accept.mock.calls[1]).toEqual(accept.mock.calls[0]);
});

test("a launch that settles without a task gives the edit back with the reason", async () => {
  const { accept, answerMachine } = await handedOver();
  answerMachine(answering(withoutTask()).please());
  await givenBack(failedFor(unreachable.explanation));
  await activateButton(resolve);
  expect(accept).toHaveBeenCalledTimes(2);
});

test("a move after a launch without a task is a new draft without its reason", async () => {
  const { answerMachine, move } = await handedOver();
  answerMachine(answering(withoutTask()).please());
  await givenBack(failedFor(unreachable.explanation));
  move(2, 1);
  await priorities("B", "C", "A");
  await expect.element(page.getByText("Edited", { exact: true })).toBeVisible();
  await expect.element(resolve).not.toBeInTheDocument();
});

for (const [when, attempt] of [
  ["whose publication is unknown", unknown()],
  ["that was interrupted before it settled", stopped(asked())],
] as const) {
  test(`a launch ${when} holds the edit, which Cancel can still end`, async () => {
    const { answerMachine, move } = await handedOver();
    answerMachine(answering(attempt).please());
    await heldForItsTask();
    move(2, 1);
    await priorities("B", "A", "C");
    await activateButton(cancel);
    await editEnded();
    await priorities("A", "B", "C");
  });
}

test("a continued launch is starting again, and ends the edit once its task is published", async () => {
  const { answerMachine } = await handedOver();
  answerMachine(answering(unknown()).please());
  await heldForItsTask();
  answerMachine(answering(running(asked().publicationUnknown())).please());
  await expect.element(starting).toBeVisible();
  await expect.element(cancel).toBeDisabled();
  answerMachine(answering(running(withTask())).please());
  await editEnded();
});

test("a continued launch that creates no task shows its newest reason", async () => {
  const { answerMachine } = await handedOver();
  answerMachine(answering(unknown()).please());
  await heldForItsTask();
  answerMachine(answering(withoutTask("Origin refused the push.")).please());
  await givenBack(failedFor("Origin refused the push."));
});

// The machine's list leaves out an attempt that needs no more attention.
test("a continued launch no longer listed is read by its ID", async () => {
  const readRetainedAttempt = vi
    .fn<MachineReadSource["readRetainedAttempt"]>()
    .mockResolvedValueOnce({ kind: "found", attempt: unknown() })
    .mockResolvedValue({ kind: "found", attempt: withoutTask() });
  const { answerMachine } = await handedOver({ readRetainedAttempt });
  answerMachine(answering(unknown()).please());
  await heldForItsTask();
  expect(readRetainedAttempt).not.toHaveBeenCalled();
  answerMachine(nothingListed);
  await expect.poll(() => readRetainedAttempt).toHaveBeenCalledTimes(1);
  await heldForItsTask();
  answerMachine(nothingListed);
  await givenBack(failedFor(unreachable.explanation));
  answerMachine(nothingListed);
  await givenBack(failedFor(unreachable.explanation));
  expect(readRetainedAttempt).toHaveBeenCalledTimes(2);
});

for (const host of ["claude", "codex"] as const) {
  test(`a lost answer's attempt in ${host} is followed until its task is published`, async () => {
    const readAfresh = vi.fn();
    const { answerMachine } = await lostHandOver({ readAfresh });
    answerMachine(answering(running(asked(host))).please());
    await expect.element(starting).toBeVisible();
    expect(readAfresh).not.toHaveBeenCalled();
    answerMachine(answering(running(withTask(asked(host)))).please());
    await editEnded();
    await expect.poll(() => readAfresh).toHaveBeenCalledTimes(1);
  });
}

for (const [what, attempt, shows] of [
  ["published its task", ended(withTask().ended(unreadable)), editEnded],
  ["may have published its task", unknown(), heldForItsTask],
  [
    "published nothing",
    withoutTask(),
    () => givenBack(failedFor(unreachable.explanation)),
  ],
] as const) {
  test(`a lost answer's attempt that already ${what} is told as it is`, async () => {
    const { answerMachine } = await lostHandOver();
    answerMachine(answering(attempt).please());
    await shows();
  });
}

test("a lost answer that no later read shows accepted gives the edit back, and is followed if it shows up", async () => {
  const { accept, answerMachine } = await lostHandOver();
  answerMachine(nothingListed);
  await givenBack(notAccepted);
  answerMachine(answering(running(asked())).please());
  await expect.element(starting).toBeVisible();
  answerMachine(answering(running(withTask())).please());
  await editEnded();
  expect(accept).toHaveBeenCalledTimes(1);
});

test("another conflict's attempt is not the lost one", async () => {
  const { answerMachine } = await lostHandOver();
  const another = makeMe.anAcceptedAttempt.requesting(
    makeMe.aLaunchRequest
      .adHoc()
      .resolvingReorderConflict({
        baseRevision: "f".repeat(40),
        identities: [task.identity],
        incoming: conflict.incoming,
      })
      .please(),
  );
  answerMachine(answering(running(another)).please());
  await givenBack(notAccepted);
});

test("a long reason and its controls read whole above stories on small screens", async () => {
  const { accept } = await conflictedDraft();
  const explanation = `${refused.explanation} ${unreachable.explanation} Check \`/Users/developer/git/open-dough/.worktrees/resolve-a-backlog-reorder-conflict-in-a-session\` first.`;
  accept.mockResolvedValue({ kind: "failed", explanation });
  await activateButton(resolve);
  const reason = failedFor(explanation.replaceAll("`", ""));
  await expect.element(reason).toBeVisible();
  await readWholeAboveStories(reason);
});

test("the line on a task that may exist reads whole above stories on small screens", async () => {
  await lostHandOver();
  await readWholeAboveStories(maybeCreated);
});
