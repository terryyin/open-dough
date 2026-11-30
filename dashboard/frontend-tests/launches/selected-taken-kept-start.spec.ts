import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { MachineAnswer } from "../../src/agentLaunch.ts";
import {
  mountBoardFrame,
  type BoardFrameMachine,
} from "../navigation/board-frame-mount.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";
import { box, phone, resizeLaunchViewport } from "./launch-layout-page.ts";

const kept = story("Resume the kept execution", 941);
const plain = story("Follow the plain Taken story", 942);

const wide = { width: 2400, height: 900 };
const selectedActions = page.getByRole("group", {
  name: "Selected story actions",
  exact: true,
});
const startExecution = selectedActions.getByRole("button", {
  name: "Start execution",
  exact: true,
});
const keptDialog = launchDialog("Start execution in Claude Code").dialog;

const workspace = "/tmp/selected-taken-kept-start";

const keptStart = {
  host: "claude",
  workflow: "execution",
  source: "open-dough",
  identity: kept.identity,
  workspace,
  branch: "claude/kept",
} as const;

async function mountKeptStart(
  answer = makeMe.aMachineAnswer.keepingStarts(keptStart),
  machine: BoardFrameMachine = {},
) {
  await mountBoardFrame(
    boardWork([], { taken: [kept, plain] }),
    wide,
    "stories",
    { answer: answer.please(), ...machine },
    { otherWork: [boardWork([], { id: "other", label: "Other Project" })] },
  );
}

test("the selected Taken story's row resumes its kept start in the kept dialog, and a story without one offers none", async () => {
  await mountKeptStart();
  await boardReading.selectStory(plain.title);
  await expect.element(startExecution).not.toBeInTheDocument();

  await boardReading.selectStory(kept.title);
  await expect
    .element(startExecution.getByText("Start execution", { exact: true }))
    .toBeVisible();
  await expect
    .element(
      storyCard(kept.title).getByRole("button", { name: "Start execution" }),
    )
    .not.toBeInTheDocument();
  await startExecution.click();
  await expect.element(keptDialog).toBeVisible();
  await expect
    .element(
      keptDialog.getByText(`The session runs in workspace ${workspace}.`, {
        exact: false,
      }),
    )
    .toBeVisible();
  await expect.element(keptDialog.getByText(kept.identity)).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(keptDialog).not.toBeInTheDocument();
  await expect.element(startExecution).toHaveFocus();
});

test("the row's kept Start is unavailable while the story has an open session, described by the card's reason", async () => {
  await mountKeptStart(
    makeMe.aMachineAnswer
      .keepingStarts({
        host: "claude",
        workflow: "execution",
        source: "open-dough",
        identity: kept.identity,
        workspace,
        branch: "claude/kept",
      })
      .observingOpen(
        makeMe.aLaunchRecord
          .executing(kept)
          .inClaudeSession({ sessionId: "open" })
          .please(),
      ),
  );
  await boardReading.selectStory(kept.title);
  await expect.element(startExecution).toBeDisabled();
  await expect
    .element(startExecution)
    .toHaveAccessibleDescription(
      /This story has an open session. Mark it done or delete its record to start another./,
    );
});

test("at phone width the selected story's kept Start shows its named icon and opens the kept dialog", async () => {
  await mountKeptStart();
  await boardReading.selectStory(kept.title);
  await resizeLaunchViewport(phone.portrait);

  await expect.element(startExecution).toHaveAccessibleName("Start execution");
  await expect
    .element(startExecution.getByText("Start execution", { exact: true }))
    .not.toBeVisible();
  expect(startExecution.element().querySelector("svg")?.checkVisibility()).toBe(
    true,
  );
  expect(box(startExecution).right).toBeLessThanOrEqual(390);
  await startExecution.click();
  await expect.element(keptDialog).toBeVisible();
});

test("a refused resume keeps its answer on the card; the retry explains its startup there and its listed session takes the keyboard once", async () => {
  const explanation = "Origin refused the story admission.";
  const accepted = makeMe.anAcceptedAttempt.executing({
    ...kept,
    source: "open-dough",
  });
  const running = makeMe.anAttemptObservation
    .of(accepted.please())
    .owned(true)
    .running(true)
    .please();
  const accept = vi
    .fn<NonNullable<BoardFrameMachine["accept"]>>()
    .mockResolvedValueOnce({ kind: "failed", explanation })
    .mockResolvedValue({ kind: "accepted", attempt: running });
  let change: (changed: boolean) => void = () => undefined;
  const changed = new Promise<boolean>((resolve) => {
    change = resolve;
  });
  let answer: MachineAnswer & { revision: string } = {
    ...makeMe.aMachineAnswer.keepingStarts(keptStart).please(),
    revision: "1".repeat(40),
  };
  await mountKeptStart(undefined, {
    read: (held) =>
      Promise.resolve(
        held === answer.revision
          ? { unchanged: true, revision: answer.revision }
          : answer,
      ),
    accept,
    waitForChange: () => changed,
  });
  await boardReading.selectStory(kept.title);
  const card = storyCard(kept.title);
  const resume = async () => {
    await startExecution.click();
    await launchDialog("Start execution in Claude Code").start.click();
  };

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

  const record = makeMe.aLaunchRecord
    .executing(kept)
    .inClaudeSession({ sessionId: "resumed" })
    .please();
  answer = {
    ...makeMe.aMachineAnswer
      .answeringAttempts(
        makeMe.anAttemptObservation
          .of(accepted.launched(record.session).please())
          .owned(true)
          .running(false)
          .please(),
      )
      .observingOpen(record)
      .please(),
    revision: "2".repeat(40),
  };
  change(true);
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
