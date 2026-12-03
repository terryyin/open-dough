// A story launch dialog's Session group, with the real installed start, a
// real bare origin (../../dashboard/test-support/support/startOrigin.ts) the page reads as GitHub would
// (../../dashboard/test-support/committedOrigin.ts), and the synthetic `claude`: one-shot is offered
// only for a host whose installation takes the policy, and a kept one-shot
// start shows the policy it was started with instead of choices.

import {
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { nextAcceptedAttemptId } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import {
  expectKeptStartOnCard,
  pressStoryStart,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import {
  chooseHost,
  radio,
  startButton,
} from "../../dashboard/test-support/support/launchDialog.ts";
import { openBacklog } from "../../dashboard/test-support/support/originBacklog.ts";
import {
  reloadUntilRead,
  untilPageRequestsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";

test("one-shot is offered only for a host whose installation takes the policy, and a kept start shows its own", async ({
  page,
  dashboard,
  origin,
}) => {
  const card = await openBacklog(page, origin);
  await pressStoryStart(card, "refinement");
  // The dialog's name follows its host.
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Start refinement in Claude Code");
  await radio(dialog, "Tracking", "One-shot").check();
  const start = startButton(dialog);
  await expect(start).toBeEnabled();

  // This project installs no Codex skills: one-shot cannot start there.
  await chooseHost(page, "refinement", "codex");
  await expect(dialog).toHaveAccessibleName("Start refinement in Codex");
  await expect(radio(dialog, "Tracking", "One-shot")).toBeDisabled();
  await expect(
    dialog.getByRole("group", { name: "Tracking" }),
  ).toHaveAccessibleDescription(
    "One-shot is not offered: the installed skills in this project do not start refinement with a session policy for this host.",
  );
  await expect(start).toBeDisabled();
  await radio(dialog, "Tracking", "Standard").check();
  await expect(start).toBeEnabled();

  // Back in Claude Code, a refused session keeps its one-shot start.
  await chooseHost(page, "refinement", "claude");
  await expect(dialog).toHaveAccessibleName("Start refinement in Claude Code");
  await expect(radio(dialog, "Tracking", "One-shot")).toBeEnabled();
  await radio(dialog, "Tracking", "One-shot").check();
  dashboard.claudeScenario("refused");
  const acceptance = nextAcceptedAttemptId(page);
  await start.click();
  const attemptId = await acceptance;
  await settledOutcome(dashboard, attemptId);
  await untilPageRequestsAnswered(page);
  await expect(card.locator(".launch-problem")).toContainText(
    "No session started; nothing was published.",
  );
  await reloadUntilRead(page);
  await expectSettledPage(page);
  const reloaded = parts(page).backlog.getByRole("article", {
    name: "Story A",
  });
  await expectKeptStartOnCard(reloaded);
  await pressStoryStart(reloaded, "refinement");
  await expect(dialog.getByRole("group", { name: "Session" })).toContainText(
    "Isolated workspace · One-shot · Wait for review, as this kept start was started.",
  );
  await expect(dialog.getByRole("radio")).toHaveCount(0);
  await expect(startButton(dialog)).toHaveAccessibleDescription(
    "Isolated workspace · One-shot · Wait for review No assignment is published; the recorded refinement waits for review and nothing is pushed.",
  );
  await expect(
    dialog.getByText(
      "The session runs in workspace ~/git/open-dough/.worktrees/story-a.",
    ),
  ).toBeAttached();
});
