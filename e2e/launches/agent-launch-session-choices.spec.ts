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
  const launchDialog = await pressStoryStart(card, "refinement");
  // The dialog's name follows its host.
  await launchDialog.showsName("Start refinement in Claude Code");
  await launchDialog.choose("Tracking", "One-shot");
  await launchDialog.expectStartEnabled();

  // This project installs no Codex skills: one-shot cannot start there.
  await launchDialog.chooseHost("codex");
  await launchDialog.showsName("Start refinement in Codex");
  await expect(launchDialog.radio("Tracking", "One-shot")).toBeDisabled();
  await expect(
    launchDialog.dialog.getByRole("group", { name: "Tracking" }),
  ).toHaveAccessibleDescription(
    "One-shot is not offered: the installed skills in this project do not start refinement with a session policy for this host.",
  );
  await launchDialog.expectStartEnabled(false);
  await launchDialog.choose("Tracking", "Standard");
  await launchDialog.expectStartEnabled();

  // Back in Claude Code, a refused session keeps its one-shot start.
  await launchDialog.chooseHost("claude");
  await launchDialog.showsName("Start refinement in Claude Code");
  await expect(launchDialog.radio("Tracking", "One-shot")).toBeEnabled();
  await launchDialog.choose("Tracking", "One-shot");
  dashboard.claudeScenario("refused");
  const acceptance = nextAcceptedAttemptId(page);
  await launchDialog.start();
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
  const kept = await pressStoryStart(reloaded, "refinement");
  const { dialog } = kept;
  await expect(dialog.getByRole("group", { name: "Session" })).toContainText(
    "Isolated workspace · One-shot · Wait for review, as this kept start was started.",
  );
  await expect(dialog.getByRole("radio")).toHaveCount(0);
  await expect(kept.startButton).toHaveAccessibleDescription(
    "Isolated workspace · One-shot · Wait for review No assignment is published; the recorded refinement waits for review and nothing is pushed.",
  );
  await expect(
    dialog.getByText(
      "The session runs in workspace ~/git/open-dough/.worktrees/story-a.",
    ),
  ).toBeAttached();
});
