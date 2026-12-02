import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { selectedStoryAction } from "../page-objects/storyActions.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";
import { box, phone, resizeLaunchViewport } from "./launch-layout-page.ts";

const kept = story("Resume the kept execution", 941);
const plain = story("Follow the plain Taken story", 942);

const wide = { width: 2400, height: 900 };
const startExecution = selectedStoryAction("Start execution");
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
) {
  await mountBoardFrame(
    boardWork([], { taken: [kept, plain] }),
    wide,
    "stories",
    { answer: answer.please() },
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

test("the selected Taken story's card says its start is kept, and its row Start is described by nothing else", async () => {
  await mountKeptStart();
  await boardReading.selectStory(kept.title);
  await expect
    .element(
      storyCard(kept.title).getByText("Started here, no session yet", {
        exact: true,
      }),
    )
    .toBeVisible();
  await expect.element(startExecution).toHaveAccessibleDescription("");
});

test("the row's kept Start is unavailable while the story has an open session, described by the card's reason", async () => {
  await mountKeptStart(
    makeMe.aMachineAnswer
      .keepingStarts(keptStart)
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
