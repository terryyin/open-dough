import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { reducedBoardMotion } from "./board-mount.ts";
import { boardReading as board } from "./board-reading-page.ts";
import { sessions, sidebar } from "./board-session-view.ts";
import { withWidthStorage } from "./side-panel-width-view.ts";
import { boardWork, story } from "./board-work.ts";

test("opening and leaving the selected Taken story's Start execution keeps the view on Taken and Recently done", async () => {
  withWidthStorage();
  await reducedBoardMotion();
  const taken = story("Resume the Taken story", 59);
  const answer = makeMe.aMachineAnswer
    .keepingStarts({
      host: "claude",
      workflow: "execution",
      source: "open-dough",
      identity: taken.identity,
      workspace: "/tmp/board-paging-launch-dialog",
      branch: "claude/taken",
    })
    .please();
  const mounted = await mountBoardFrame(
    boardWork(
      [story("Read the first story", 8), story("Read the second story", 9)],
      { taken: [taken] },
    ),
    { width: 1100, height: 900 },
    "stories",
    { answer },
  );
  await sessions.click();
  await expect.element(sidebar).toBeVisible();
  await board.shows(["Backlog", "Taken"], ["Recently done 0 entries"]);
  await board.control("Recently done").click();
  const atTaken = () =>
    board.shows(["Taken", "Recently done"], ["Backlog 2 entries"]);
  await atTaken();
  await board.selectStory(taken.title);
  await atTaken();
  const dialog = page.getByRole("dialog", {
    name: "Start execution in Claude Code",
  });
  await page
    .getByRole("group", { name: "Selected story actions", exact: true })
    .getByRole("button", { name: "Start execution", exact: true })
    .click();
  await expect.element(dialog).toBeVisible();
  await expect
    .poll(() => dialog.element().contains(document.activeElement))
    .toBe(true);
  await atTaken();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog).not.toBeInTheDocument();
  await atTaken();
  mounted.remount();
  await expect.element(sidebar).toBeVisible();
  await atTaken();
});
