import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { WorkEntry } from "../../src/publishedWork.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { changingBoardMachine } from "../navigation/changing-board-machine.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import {
  selectedStoryAction,
  selectedStoryActions,
} from "../page-objects/storyActions.ts";
import {
  answerTerminal,
  closeTerminal,
  terminal,
} from "../navigation/board-session-view.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { box, phone, resizeLaunchViewport } from "./launch-layout-page.ts";

const selectedActions = selectedStoryActions();

const running = story("Resume the running execution", 931);
const other = story("Follow the other running execution", 932);

// Wide enough that the open Side panel leaves every column on the Board.
const wide = { width: 2400, height: 900 };
const openTerminal = selectedStoryAction("Open terminal");

const session = (entry: WorkEntry, sessionId: string, minute: number) =>
  makeMe.aLaunchRecord
    .executing(entry)
    .inClaudeSession({ sessionId })
    .launchedAt(`2026-11-30T09:${String(minute).padStart(2, "0")}:00.000Z`)
    .please();

// The running story holds an older and a newer attachable session, a still
// newer one its host no longer reports and a retained Done one; the other
// holds one.
async function mountTwoRunningStories(viewport: {
  width: number;
  height: number;
}) {
  answerTerminal();
  const answer = makeMe.aMachineAnswer
    .observingOpen(
      session(running, "older", 1),
      session(running, "current", 2),
      session(other, "other", 3),
    )
    .observingUnavailable(session(running, "gone", 4))
    .observingDone(
      makeMe.aLaunchRecord
        .executing(running)
        .inClaudeSession({ sessionId: "done" })
        .launchedAt("2026-11-30T08:00:00.000Z")
        .markedDoneAt("2026-11-30T08:30:00.000Z")
        .please(),
    )
    .please();
  await mountBoardFrame(
    boardWork([], { taken: [running, other] }),
    viewport,
    "stories",
    { answer },
  );
}

const entryOf = (key: string) => {
  const entry = document.querySelector(`[data-shows-session="${key}"]`);
  if (!(entry instanceof HTMLElement))
    throw new Error(`Expected the session entry of ${key}.`);
  return entry;
};

const entryTerminal = (key: string) =>
  page.elementLocator(entryOf(key)).getByRole("button", {
    name: "Open terminal",
    exact: true,
  });

async function expectShownTerminal(title: string, key: string) {
  await expect
    .element(terminal.getByRole("heading", { name: title, exact: true }))
    .toBeVisible();
  await expect
    .poll(() =>
      [...document.querySelectorAll("[data-shows-session]")]
        .filter((entry) => entry.textContent.includes("Shown in terminal"))
        .map((entry) => entry.getAttribute("data-shows-session")),
    )
    .toEqual([key]);
}

test("the selected Taken story's row opens its newest attachable session and returns focus to the opener that is still there", async () => {
  await mountTwoRunningStories(wide);
  await expect.element(selectedActions).not.toBeInTheDocument();

  await boardReading.selectStory(running.title);
  await expect
    .element(openTerminal.getByText("Open terminal", { exact: true }))
    .toBeVisible();
  await openTerminal.click();
  await expectShownTerminal(running.title, "claude:current");
  await expect
    .poll(() => terminal.element().contains(document.activeElement))
    .toBe(true);

  await boardReading.selectStory(other.title);
  await expectShownTerminal(running.title, "claude:current");
  await closeTerminal();
  await boardReading.expectStorySelection(storyCard(other.title), true);
  await expect
    .poll(() => document.activeElement)
    .toBe(entryOf("claude:current"));

  await openTerminal.click();
  await expectShownTerminal(other.title, "claude:other");
  await closeTerminal();
  await boardReading.expectStorySelection(storyCard(other.title), true);
  await expect.element(openTerminal).toHaveFocus();

  await boardReading.selectStory(other.title, false);
  await expect.element(selectedActions).not.toBeInTheDocument();
});

test("at phone width the selected Taken story's row shows the named terminal icon and opens the terminal", async () => {
  await mountTwoRunningStories(wide);
  await boardReading.selectStory(running.title);
  await resizeLaunchViewport(phone.portrait);

  await expect.element(openTerminal).toHaveAccessibleName("Open terminal");
  await expect
    .element(openTerminal.getByText("Open terminal", { exact: true }))
    .not.toBeVisible();
  expect(openTerminal.element().querySelector("svg")?.checkVisibility()).toBe(
    true,
  );
  expect(box(openTerminal).right).toBeLessThanOrEqual(390);

  await openTerminal.click();
  await expectShownTerminal(running.title, "claude:current");
});

test("the Taken card keeps its current session's entry without the row's Open terminal while older and Done sessions open from their own entries", async () => {
  await mountTwoRunningStories(wide);
  await boardReading.selectStory(running.title);
  await expect.element(openTerminal).toBeVisible();

  const current = page.elementLocator(entryOf("claude:current"));
  await expect
    .element(current.getByRole("button", { name: "Session details" }))
    .toBeVisible();
  await expect.element(entryTerminal("claude:current")).not.toBeInTheDocument();
  await entryTerminal("claude:older").click();
  await expectShownTerminal(running.title, "claude:older");
  await closeTerminal();

  const doneHistory = storyCard(running.title)
    .element()
    .querySelector("details.story-card-done summary");
  if (doneHistory === null)
    throw new Error("Expected the card's Done history.");
  await page.elementLocator(doneHistory).click();
  await entryTerminal("claude:done").click();
  await expectShownTerminal(running.title, "claude:done");
});

test("while the selected Taken story starts here, the row's Open terminal is unavailable and described by the card's startup status", async () => {
  answerTerminal();
  const accepted = makeMe.anAcceptedAttempt.executing({
    ...running,
    source: "open-dough",
  });
  const open = session(running, "current", 2);
  const { machine, answer } = changingBoardMachine(
    makeMe.aMachineAnswer
      .answeringAttempts(
        makeMe.anAttemptObservation
          .of(accepted.please())
          .owned(true)
          .running(true)
          .please(),
      )
      .observingOpen(open)
      .please(),
  );
  await mountBoardFrame(
    boardWork([], { taken: [running] }),
    wide,
    "stories",
    machine,
  );
  await boardReading.selectStory(running.title);
  const startingHere = "Starting execution in Claude Code…";
  await expect
    .element(storyCard(running.title).getByText(startingHere))
    .toBeVisible();
  await expect.element(openTerminal).toBeDisabled();
  await expect
    .element(openTerminal)
    .toHaveAccessibleDescription(new RegExp(startingHere));

  // The machine no longer reports the startup; its session stays open.
  answer(makeMe.aMachineAnswer.observingOpen(open).please());
  await expect.element(openTerminal).toBeEnabled();
});
