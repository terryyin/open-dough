// An unattached session keeps its instruction and policy through touch
// editing, then cancels or explicitly submits through the real start origin.
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  startSession,
  startSessionDialog,
  startSessionField,
} from "../../dashboard/test-support/startSessionPage.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  closeSidePanelToBoard,
  expectEveryControlReachable,
  expectNoSidewaysScrollIn,
  tapWhereShown,
} from "../../dashboard/test-support/pageLayout.ts";
import {
  phoneLaunchTouchViewport,
  tapChoice,
  typeInstructionLine,
} from "../../dashboard/test-support/touchLaunchPage.ts";
import {
  radio,
  startButton,
} from "../../dashboard/test-support/support/sessionDialog.ts";
import { startedSessionTerminal } from "../../dashboard/test-support/support/startedSessionTerminal.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";

const executionCheckoutEffects =
  "Execution checkout · Automatically land Start publishes a Taken story before the session opens. The session runs in this project's execution checkout, with its existing changes; verified results land on origin without another review. Pressing Start authorizes that push.";

const { name, portrait, landscape } = phoneLaunchTouchViewport;

test.describe(`${name} touch session editing`, () => {
  test.use({ viewport: portrait, hasTouch: true });

  test("the draft survives rotation and constrained height, Cancel sends nothing, and explicit Start shows acceptance then the actual session", async ({
    page,
    origin,
    dashboard,
  }) => {
    await openInstalledStoryBoard(page, origin);
    const launcher = startSession(page, "Open Dough");
    await tapWhereShown(launcher);
    const dialog = startSessionDialog(page, "Open Dough");
    const instruction = startSessionField(dialog);
    let draft =
      "Review the current work.\n\nKeep this exact multiline question 日本語.\nWhat remains?";
    await instruction.fill(draft);
    const executionCheckout = radio(dialog, "Workspace", "Execution checkout");
    const autoLand = radio(dialog, "After checks", "Automatically land");
    for (const choice of [
      radio(dialog, "Workspace", "Isolated workspace"),
      autoLand,
      executionCheckout,
    ]) {
      await expect(choice).toBeEnabled();
      await tapChoice(choice);
      await expect(choice).toBeChecked();
    }
    const start = startButton(dialog);
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    for (const viewport of [
      landscape,
      { width: portrait.width, height: 300 },
      portrait,
    ]) {
      await page.setViewportSize(viewport);
      await expect(instruction).toHaveValue(draft);
      await expect(executionCheckout).toBeChecked();
      await expect(autoLand).toBeChecked();
      await expect(start).toHaveAccessibleDescription(executionCheckoutEffects);
      for (const kept of [
        start,
        cancel,
        dialog.getByText("Pressing Start authorizes that push."),
      ])
        await expect(kept).toBeInViewport({ ratio: 1 });
      await instruction.evaluate((field) => {
        field.scrollIntoView({ block: "center" });
      });
      await tapWhereShown(instruction);
      await expect(instruction).toBeFocused();
      if (viewport.height === 300) {
        draft = await typeInstructionLine(
          instruction,
          draft,
          "Edited with limited visible height.",
        );
        await expect(instruction).toHaveValue(draft);
      }
      await expectNoSidewaysScrollIn(page, dialog);
      await expectEveryControlReachable(dialog);
      expect(dashboard.claudeLaunchCalls()).toEqual([]);
    }
    await tapWhereShown(cancel);
    await expect(dialog).toBeHidden();
    await expect(launcher).toBeFocused();
    expect(dashboard.claudeLaunchCalls()).toEqual([]);

    await tapWhereShown(launcher);
    await expect(instruction).toHaveValue("");
    await instruction.fill(draft);
    dashboard.claudeScenario("held");
    await page.setViewportSize({ width: portrait.width, height: 300 });
    await tapWhereShown(start);
    await expect(dialog).toBeHidden();
    await expect(launcher).toBeDisabled();
    await expect(page.locator(".start-session-answer")).toContainText(
      "Admitting a story.",
    );
    await expect
      .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
      .toHaveLength(1);
    expect(
      dashboard
        .claudeLaunches()[0]
        ?.instruction?.split("\n\nDashboard reporting context:")[0],
    ).toBe(draft);
    dashboard.releaseHeldClaude();
    const entry = sessionEntriesIn(parts(page).taken);
    await closeSidePanelToBoard(await startedSessionTerminal(page, entry));
    await expect(parts(page).adHocStarted).toHaveCount(0);
    await expect(entry).toHaveCount(1);
    await expect(launcher).toBeEnabled();
    expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
  });
});
