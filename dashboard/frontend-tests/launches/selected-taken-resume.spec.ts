import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  mountBoardFrame,
  type BoardFrameMachine,
} from "../navigation/board-frame-mount.ts";
import { changingBoardMachine } from "../navigation/changing-board-machine.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { selectedStoryAction } from "../page-objects/storyActions.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";

// The answers the selected Taken story's resume of its kept start brings to
// its row and its card.

const kept = story("Resume the kept execution", 941);
const plain = story("Follow the plain Taken story", 942);

const wide = { width: 2400, height: 900 };
const startExecution = selectedStoryAction("Start execution");
const keptDialog = launchDialog("Start execution in Claude Code").dialog;

const keptStart = {
  host: "claude",
  workflow: "execution",
  source: "open-dough",
  identity: kept.identity,
  workspace: "/tmp/selected-taken-resume",
  branch: "claude/kept",
} as const;

const accepted = () =>
  makeMe.anAcceptedAttempt.executing({ ...kept, source: "open-dough" });

async function mountKeptStart(machine: BoardFrameMachine) {
  await mountBoardFrame(
    boardWork([], { taken: [kept, plain] }),
    wide,
    "stories",
    machine,
    { otherWork: [boardWork([], { id: "other", label: "Other Project" })] },
  );
}

// The resumed start's attempt while it runs, and the machine's answer once
// its session "resumed" opens.
const running = () =>
  makeMe.anAttemptObservation
    .of(accepted().please())
    .owned(true)
    .running(true)
    .please();

const resumedSessionAnswer = () => {
  const record = makeMe.aLaunchRecord
    .executing(kept)
    .inClaudeSession({ sessionId: "resumed" })
    .please();
  return makeMe.aMachineAnswer
    .answeringAttempts(
      makeMe.anAttemptObservation
        .of(accepted().launched(record.session).please())
        .owned(true)
        .running(false)
        .please(),
    )
    .observingOpen(record)
    .please();
};

// Mounts the selected kept story on a machine whose answer the case changes.
async function selectResumableKeptStart(
  accept: NonNullable<BoardFrameMachine["accept"]>,
) {
  const keptAnswer = makeMe.aMachineAnswer.keepingStarts(keptStart);
  const { machine, setAnswer, answer } = changingBoardMachine(
    keptAnswer.please(),
  );
  await mountKeptStart({
    ...machine,
    accept: async (...args) => {
      const reply = await accept(...args);
      if (reply.kind === "accepted")
        setAnswer(keptAnswer.answeringAttempts(reply.attempt).please());
      return reply;
    },
  });
  await boardReading.selectStory(kept.title);
  return answer;
}

const resume = async () => {
  await startExecution.click();
  await launchDialog("Start execution in Claude Code").start.click();
};

test("a recording stop beside the kept start describes the row's Start with the card's failed answer", async () => {
  const explanation = "Origin published the Take but its record stopped.";
  await mountKeptStart({
    answer: makeMe.aMachineAnswer
      .keepingStarts(keptStart)
      .answeringAttempts(
        makeMe.anAttemptObservation
          .of(
            accepted()
              .published("a".repeat(40))
              .ended({ kind: "failed", reason: "unrecorded", explanation })
              .please(),
          )
          .owned(true)
          .running(false)
          .please(),
      )
      .please(),
  });
  await boardReading.selectStory(kept.title);
  await expect
    .element(storyCard(kept.title).getByText(`Launch failed: ${explanation}`))
    .toBeVisible();
  await expect.element(startExecution).toBeDisabled();
  await expect
    .element(startExecution)
    .toHaveAccessibleDescription(new RegExp(explanation));
});

test("after a resume succeeds while the story stays selected, its row offers Open terminal and no Start execution or Follow up", async () => {
  const answer = await selectResumableKeptStart(() =>
    Promise.resolve({ kind: "accepted", attempt: running() }),
  );
  await resume();
  await expect.element(startExecution).toBeDisabled();

  answer(resumedSessionAnswer());
  await expect.element(selectedStoryAction("Open terminal")).toBeVisible();
  await expect.element(startExecution).not.toBeInTheDocument();
  await expect
    .element(selectedStoryAction("Follow up"))
    .not.toBeInTheDocument();
});

test("a refused resume keeps its answer on the card; the retry explains its startup there and its listed session takes the keyboard once", async () => {
  const explanation = "Origin refused the story admission.";
  const accept = vi
    .fn<NonNullable<BoardFrameMachine["accept"]>>()
    .mockResolvedValueOnce({ kind: "failed", explanation })
    .mockResolvedValue({ kind: "accepted", attempt: running() });
  const answer = await selectResumableKeptStart(accept);
  const card = storyCard(kept.title);

  await resume();
  await expect
    .element(card.getByText(`Launch failed: ${explanation}`))
    .toBeVisible();
  await expect
    .element(startExecution)
    .toHaveAccessibleDescription(new RegExp(explanation));

  await resume();
  await expect.element(keptDialog).not.toBeInTheDocument();
  await expect.element(startExecution).toBeDisabled();
  await expect.element(card).toHaveFocus();
  const startingHere = "Starting execution in Claude Code…";
  await expect.element(card.getByText(startingHere)).toBeVisible();
  await expect
    .element(startExecution)
    .toHaveAccessibleDescription(new RegExp(startingHere));
  await boardReading.selectStory(plain.title);
  card.element().focus();

  answer(resumedSessionAnswer());
  const entry = () =>
    document.querySelector('[data-shows-session="claude:resumed"]');
  await expect.poll(() => entry() !== null).toBe(true);
  await expect.poll(() => document.activeElement === entry()).toBe(true);
  expect(accept).toHaveBeenCalledTimes(2);

  // Switching project and back mounts the entry again on the same page.
  const project = (name: string) =>
    page
      .getByRole("radiogroup", { name: "Project" })
      .getByRole("radio", { name, exact: true });
  await project("Other Project").click();
  await expect.poll(() => entry()).toBe(null);
  await project("Open Dough").click();
  await expect.poll(() => entry() !== null).toBe(true);
  await expect.element(project("Open Dough")).toHaveFocus();
});
