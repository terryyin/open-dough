// While a selected Backlog story has an ongoing session, the Dashboard action
// row offers that session's Open terminal where the story's Starts were, and
// the story's card entry offers none of its own.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { answerTerminal, terminal } from "../navigation/board-session-view.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { changingBoardMachine } from "../navigation/changing-board-machine.ts";
import { visibleParts } from "../navigation/board-accessibility.ts";
import {
  dashboardActions,
  selectedStoryAction,
  selectedStoryStart,
} from "../page-objects/storyActions.ts";

const refining = story("Refine the installer's dry run", 941);
// Another story's running startup, whose end prompts the machine's next read.
const other = story("Start the other story", 942);
const otherStartup = makeMe.anAttemptObservation
  .of(
    makeMe.anAcceptedAttempt
      .executing({ ...other, source: "open-dough" })
      .please(),
  )
  .owned(true)
  .running(true)
  .please();
const wide = { width: 2400, height: 900 };
const openTerminal = selectedStoryAction("Open terminal");

const ongoing = makeMe.aLaunchRecord
  .refining(refining)
  .inClaudeSession({ sessionId: "ongoing" })
  .please();

const rowNames = () =>
  visibleParts(dashboardActions().element(), "button, [role=separator]").map(
    (part) => part.getAttribute("aria-label") ?? part.getAttribute("role"),
  );

async function selectRefining(first: MachineAnswer) {
  answerTerminal();
  const changing = changingBoardMachine(first);
  await mountBoardFrame(
    boardWork([refining, other]),
    wide,
    "stories",
    changing.machine,
  );
  await boardReading.selectStory(refining.title);
  return changing;
}

test("an ongoing session's Open terminal takes the Starts' place before the separator, and marking it done returns the Starts", async () => {
  const { answer } = await selectRefining(
    makeMe.aMachineAnswer
      .answeringAttempts(otherStartup)
      .observingOpen(ongoing)
      .please(),
  );
  await expect.element(openTerminal).toBeVisible();
  expect(rowNames().slice(1, 4)).toEqual([
    "Open terminal",
    "separator",
    "Review changes",
  ]);
  await expect
    .element(selectedStoryStart("refinement"))
    .not.toBeInTheDocument();
  await expect.element(selectedStoryStart("execution")).not.toBeInTheDocument();
  await expect
    .element(
      storyCard(refining.title).getByRole("button", { name: "Open terminal" }),
    )
    .not.toBeInTheDocument();
  await openTerminal.click();
  await expect
    .element(terminal.getByRole("heading", { name: refining.title }))
    .toBeVisible();

  answer(
    makeMe.aMachineAnswer
      .observingDone(
        makeMe.aLaunchRecord
          .refining(refining)
          .inClaudeSession({ sessionId: "ongoing" })
          .markedDoneAt("2026-12-03T09:00:00.000Z")
          .please(),
      )
      .please(),
  );
  await expect.element(selectedStoryStart("refinement")).toBeEnabled();
  await expect.element(selectedStoryStart("execution")).toBeVisible();
  await expect.element(openTerminal).not.toBeInTheDocument();
});

test("when the session's host offers no embedded terminal, the row shows neither the Starts nor an Open terminal", async () => {
  await selectRefining(
    makeMe.aMachineAnswer
      .observingOpen(ongoing)
      .withoutEmbeddedTerminal("claude")
      .please(),
  );
  await expect
    .element(storyCard(refining.title).getByRole("list", { name: "Sessions" }))
    .toBeVisible();
  await expect.element(openTerminal).not.toBeInTheDocument();
  await expect
    .element(selectedStoryStart("refinement"))
    .not.toBeInTheDocument();
  expect(rowNames()).not.toContain("separator");
});

test("an ongoing entry whose workspace is missing keeps Read final report on a host without an embedded terminal, and the row offers no Open terminal", async () => {
  await selectRefining(
    makeMe.aMachineAnswer
      .observing(
        makeMe.anObservedLaunch
          .of(ongoing)
          .withSessionState(makeMe.aSessionState.loaded("working").please())
          .withWorkspace("missing")
          .please(),
      )
      .withoutEmbeddedTerminal("claude")
      .please(),
  );
  await expect
    .element(
      storyCard(refining.title).getByRole("button", {
        name: "Read final report",
      }),
    )
    .toBeVisible();
  await expect.element(openTerminal).not.toBeInTheDocument();
  await expect
    .element(selectedStoryStart("refinement"))
    .not.toBeInTheDocument();
});
