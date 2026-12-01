// The selected Taken story's whole-story Follow up in the Dashboard actions:
// withheld while a session the story retains still opens its terminal,
// offered once none does, and sent with the Taken story as its source. Which
// sessions offer a session's own Follow up is in
// ./follow-up-availability.spec.ts; the integrated journey is
// ../../../e2e/launches/agent-launch-follow-up-session.spec.ts.

import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import {
  mountBoardFrame,
  type BoardFrameMachine,
} from "../navigation/board-frame-mount.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import {
  selectedStoryAction,
  selectedStoryActions,
} from "../page-objects/storyActions.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { changingBoardMachine } from "../navigation/changing-board-machine.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";
import { box, phone, resizeLaunchViewport } from "./launch-layout-page.ts";

const selectedActions = selectedStoryActions();

const followed = story("Cache the build", 951);
const other = story("Tidy the changelog", 952);

const wide = { width: 2400, height: 900 };
const followUp = selectedStoryAction("Follow up");

const doneSession = (entry: typeof followed, sessionId: string) =>
  makeMe.aLaunchRecord
    .executing(entry)
    .inClaudeSession({ sessionId })
    .markedDoneAt("2026-11-17T00:00:00.000Z")
    .please();

const takenAnswer = (
  records: (
    ...done: LaunchRecord[]
  ) => ReturnType<typeof makeMe.aMachineAnswer.observingDone>,
) => records(doneSession(followed, "followed"), doneSession(other, "other"));

const mountTaken = (machine: BoardFrameMachine) =>
  mountBoardFrame(
    boardWork([], { taken: [followed, other] }),
    wide,
    "stories",
    machine,
  );

const reopenable = (...done: LaunchRecord[]) =>
  makeMe.aMachineAnswer.observingDone(...done);
const lost = (...done: LaunchRecord[]) =>
  makeMe.aMachineAnswer.observingUnavailable(...done);
// The followed story also keeps a refused execution start to resume.
const lostWithKeptStart = (...done: LaunchRecord[]) =>
  makeMe.aMachineAnswer
    .keepingStarts({
      host: "claude",
      workflow: "execution",
      source: "open-dough",
      identity: followed.identity,
      workspace: "/tmp/selected-taken-follow-up",
      branch: "claude/kept",
    })
    .observingUnavailable(...done);

test("a retained Done session that still opens its terminal withholds the selected story's Follow up", async () => {
  await mountTaken({ answer: takenAnswer(reopenable).please() });
  await boardReading.selectStory(followed.title);
  await expect.element(followUp).not.toBeInTheDocument();
});

test("once no retained session opens a terminal, the selected story's row Follow up names its Taken status and Start sends the Taken story; its card offers none", async () => {
  const accept = vi
    .fn<NonNullable<BoardFrameMachine["accept"]>>()
    .mockResolvedValue({ kind: "failed", explanation: "Declined." });
  await mountTaken({ answer: takenAnswer(lost).please(), accept });
  await boardReading.selectStory(followed.title);
  await expect
    .element(
      storyCard(followed.title).getByRole("button", { name: /^Follow up/ }),
    )
    .not.toBeInTheDocument();

  await followUp.click();
  const { dialog, instruction, start } = launchDialog();
  await expect
    .element(dialog.getByText("Status: Taken", { exact: true }))
    .toBeVisible();
  await instruction.fill("Check the cache");
  await start.click();
  await expect.poll(() => accept.mock.calls.length).toBe(1);
  expect(accept.mock.calls[0]?.[0]).toMatchObject({
    workflow: "ad-hoc",
    instruction: "Check the cache",
    followUp: {
      story: { identity: followed.identity, status: "taken" },
    },
  });
});

test("a Follow up opened for one selected story stays bound to it after the selection changes", async () => {
  const accept = vi
    .fn<NonNullable<BoardFrameMachine["accept"]>>()
    .mockResolvedValue({ kind: "failed", explanation: "Declined." });
  await mountTaken({ answer: takenAnswer(lost).please(), accept });
  await boardReading.selectStory(followed.title);
  await followUp.click();
  await launchDialog().instruction.fill("Check the cache");
  await launchDialog().start.click();
  await expect
    .element(selectedActions.getByText("Launch failed: Declined."))
    .toBeVisible();

  await boardReading.selectStory(other.title);
  await expect
    .element(selectedActions.getByText(/Launch failed/))
    .not.toBeInTheDocument();
  await followUp.click();
  await expect
    .element(launchDialog().dialog.getByText(other.identity, { exact: false }))
    .toBeVisible();
  await launchDialog().instruction.fill("Check the changelog");
  await launchDialog().start.click();
  await expect.poll(() => accept.mock.calls.length).toBe(2);
  expect(accept.mock.calls[1]?.[0]).toMatchObject({
    followUp: { story: { identity: other.identity } },
  });
});

test("at phone width the selected story's Follow up shows its named icon and opens its dialog", async () => {
  await mountTaken({ answer: takenAnswer(lost).please() });
  await boardReading.selectStory(followed.title);
  await resizeLaunchViewport(phone.portrait);

  await expect.element(followUp).toHaveAccessibleName("Follow up");
  await expect
    .element(followUp.getByText("Follow up", { exact: true }))
    .not.toBeVisible();
  expect(followUp.element().querySelector("svg")?.checkVisibility()).toBe(true);
  expect(box(followUp).right).toBeLessThanOrEqual(390);
  await followUp.click();
  await expect
    .element(launchDialog().dialog.getByText("Status: Taken", { exact: true }))
    .toBeVisible();
});

test("while the selected story is starting, its row Follow up is unavailable and names the card's startup status", async () => {
  const running = makeMe.anAttemptObservation
    .of(
      makeMe.anAcceptedAttempt
        .executing({ ...followed, source: "open-dough" })
        .please(),
    )
    .owned(true)
    .running(true)
    .please();
  const startup = takenAnswer(lostWithKeptStart);
  const { machine, setAnswer } = changingBoardMachine(startup.please());
  await mountTaken({
    ...machine,
    accept: () => {
      setAnswer(startup.answeringAttempts(running).please());
      return Promise.resolve({ kind: "accepted", attempt: running });
    },
  });
  await boardReading.selectStory(followed.title);
  await expect.element(followUp).toBeEnabled();

  await selectedStoryAction("Start execution").click();
  await launchDialog("Start execution in Claude Code").start.click();
  const startingHere = "Starting execution in Claude Code…";
  await expect
    .element(storyCard(followed.title).getByText(startingHere))
    .toBeVisible();
  await expect.element(followUp).toBeDisabled();
  await expect
    .element(followUp)
    .toHaveAccessibleDescription(new RegExp(startingHere));
});
