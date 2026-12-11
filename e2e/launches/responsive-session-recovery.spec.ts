// A slow start stays progressing through its warning threshold and launches
// automatically; a published read failure after settlement is recovered in
// Startup recovery. These page journeys use real installed starts and origin.

import { attempts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { storyCardSessions } from "../../dashboard/test-support/dashboardPage.ts";
import {
  expect,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import { holdLaterTrunkTransfers } from "../../dashboard/test-support/laterTrunkTransfers.ts";
import {
  needsReconciliation,
  recheckOf,
  startExecution,
  subject,
  worktrees,
} from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  expectProtected,
  holdAcceptanceAnswers,
  openStories,
  test,
} from "../../dashboard/test-support/responsiveStart.ts";
import {
  countMachineReads,
  indicatorOf,
  recordAnnouncements,
} from "../../dashboard/test-support/responsiveAccess.ts";
import {
  passCheckPace,
  reloadUntilRead,
  untilPageAnsweredButChangeWaits,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { holdSessionReads } from "../../dashboard/test-support/sessionStatePace.ts";
import {
  pressStoryStart,
  storyInspect,
} from "../../dashboard/test-support/storyCardControls.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";

test.use({ projectFolders: ["open-dough"], launchTimeoutMs: 60_000 });

test.describe("a start past its warning threshold", () => {
  test.use({ startTimeoutMs: 500 });

  test("warns once, keeps progressing through reload with no recovery, and launches automatically once", async ({
    page,
    dashboard,
    origin,
  }) => {
    const push = origin.holdPushes();
    await pausePageClockAt(page, new Date());
    const { story, takenStory, other } = await openStories(page, origin);
    const announced = await recordAnnouncements(page);
    const warningAnnouncements = async () =>
      (await announced()).filter((words) =>
        words.includes("Still starting after"),
      );
    const reads = countMachineReads(page);
    const launch = await pressStoryStart(story, "execution");
    await untilPageAnsweredButChangeWaits(page);
    // Neither the acceptance nor a sessions read may show the slow warning
    // before the browser's elapsed-time clock advances. Changing system time
    // alone does not render the warning again or repeat its announcement.
    const acceptance = await holdAcceptanceAnswers(page);
    const sessions = await holdSessionReads(page);
    try {
      await launch.start();
      await acceptance.reached;
      const [accepted] = await attempts(dashboard);
      if (accepted === undefined) throw new Error("The start was not accepted");
      await expect
        .poll(async () => (await attempts(dashboard))[0]?.slowSince)
        .toBeDefined();
      expect(await warningAnnouncements()).toEqual([]);
      // Only the browser's elapsed-time display advances; the real start stays held.
      await page.clock.setSystemTime(Date.parse(accepted.acceptedAt) + 120_000);
    } finally {
      acceptance.release();
      sessions.answer();
    }
    await launch.expectHidden();
    const [slow] = await attempts(dashboard);
    expect(slow).toMatchObject({
      owned: true,
      publication: { kind: "unknown" },
    });
    expect(slow?.outcome).toBeUndefined();
    const warning =
      "Still starting after 2 minutes. The start goes on in workspace ~/git/open-dough/.worktrees/story-a on branch claude/story-a; its session starts when it finishes.";
    await expectProtected(story);
    const progressing = story.locator(".story-card-startup-progressing");
    await expect(progressing).toHaveText(`Preparing execution… ${warning}`);
    expect(await indicatorOf(progressing)).toEqual({
      shown: true,
      animation: "story-card-startup-pulse",
    });
    await expect(story).not.toContainText("Started here, no session yet");
    await expect
      .poll(warningAnnouncements)
      .toEqual([`Story A: execution start. ${warning}`]);
    const readsBefore = reads();
    await passCheckPace(page);
    await expect.poll(reads).toBeGreaterThan(readsBefore);
    expect(await warningAnnouncements()).toHaveLength(1);
    await expect(story).not.toContainText(needsReconciliation);
    await expect(parts(page).startupRecovery).toHaveCount(0);
    await expect(other.getByRole("button", { disabled: true })).toHaveCount(0);
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
    await reloadUntilRead(page);
    await expectProtected(story);
    await expect(progressing).toHaveText(`Preparing execution… ${warning}`);
    expect(await indicatorOf(progressing)).toEqual({
      shown: true,
      animation: "story-card-startup-pulse",
    });
    await expect(parts(page).startupRecovery).toHaveCount(0);
    push.release();
    await expect(storyCardSessions(takenStory)).toHaveCount(1, {
      timeout: 30_000,
    });
    await expect(takenStory).not.toContainText(needsReconciliation);
    await expect(await storyInspect(takenStory)).toBeEnabled();
    await expect(parts(page).startupRecovery).toHaveCount(0);
    const taken = (await origin.originGit("rev-parse", "main")).trim();
    expect(await attempts(dashboard)).toEqual([
      expect.objectContaining({
        id: slow?.id,
        acceptedAt: slow?.acceptedAt,
        publication: { kind: "published", revision: taken },
        outcome: expect.objectContaining({ kind: "launched" }),
      }),
    ]);
    expect(await origin.takenProfiles()).toHaveLength(1);
    expect(worktrees(origin)).toHaveLength(1);
    expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
  });
});

test("a failed published read after settlement is said beside the project's actions and rechecked there", async ({
  page,
  dashboard,
  origin,
}) => {
  await pausePageClockAt(page, new Date());
  const { published, story, takenStory } = await openStories(page, origin);
  // The start's own fresh check of published Git answers; with its Take held,
  // the settling's fresh read then waits at Git, and origin hangs up.
  const push = origin.holdPushes();
  await startExecution(story);
  const transfer = holdLaterTrunkTransfers(
    dashboard.home,
    published.repository,
  );
  push.release();
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.outcome?.kind, {
      timeout: 30_000,
    })
    .toBe("launched");
  await transfer.untilHeld();
  transfer.fail();
  const recovery = parts(page).startupRecovery;
  await expect(recovery).toContainText(
    "Waiting for published story state: The latest read of published work failed",
    { timeout: 30_000 },
  );
  await expect(recovery.getByRole("button", { name: /^Continue/ })).toHaveCount(
    0,
  );
  await expectProtected(story);

  transfer.release();
  await recheckOf(page, subject).click();
  await passCheckPace(page);
  await expect(storyCardSessions(takenStory)).toHaveCount(1);
  await expect(await storyInspect(takenStory)).toBeEnabled();
  await expect(parts(page).startupRecovery).toHaveCount(0);
  expect(dashboard.claudeLaunchCalls()).toHaveLength(1);
});
