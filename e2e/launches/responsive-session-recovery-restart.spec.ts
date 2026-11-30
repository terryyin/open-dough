// Startup a closed server left unsettled is recovered outside the card
// (./responsive-session-recovery.spec.ts tells the common contract): after a
// server restart on the same machine, a reload, a project switch, and on a
// second page, its story's frame stays protected statically and Startup
// recovery offers its continuation, which runs that same attempt once; a
// fresh start of the story is refused meanwhile. A story removed from the
// published snapshot keeps its recovery beside the project's actions, with
// no card locked.

import {
  accept,
  attempts,
  launchRequest,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import {
  storyCardSessions,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  expect,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  continueLabel,
  expectRecoveryOffered,
  expectStaticallyProtected,
  needsReconciliation,
  recoveryOf,
  removeQueuedStory,
  restartAfterPush,
  startExecution,
  subject,
  worktrees,
} from "../../dashboard/test-support/responsiveRecovery.ts";
import {
  openStories,
  test,
} from "../../dashboard/test-support/responsiveStart.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { projectTab } from "../../dashboard/test-support/projectChoice.ts";
import {
  openUntilRead,
  passCheckPace,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

test.use({ projectFolders: ["open-dough"], launchTimeoutMs: 60_000 });

test("a start a closed server left unsettled stays protected after restart, reload, project switch and on a second page, and continues once", async ({
  page,
  dashboard,
  origin,
  github,
}) => {
  const push = origin.holdPushes();
  await pausePageClockAt(page, new Date());
  const { story, takenStory, other } = await openStories(page, origin);
  await startExecution(page, story);
  await expect.poll(() => push.isHeld(), { timeout: 30_000 }).toBe(true);
  const [running] = await attempts(dashboard);
  if (running === undefined) throw new Error("No accepted running start");
  expect(running.owned).toBe(true);

  const restarted = await restartAfterPush(dashboard, push, origin, github);
  try {
    expect(await attempts(restarted)).toEqual([
      expect.objectContaining({ id: running.id, owned: false }),
    ]);
    expect(restarted.claudeLaunchCalls()).toEqual([]);
    // Its Take reached origin while no server ran it.
    await reloadUntilRead(page);
    await expectStaticallyProtected(takenStory);
    await expect(takenStory).toContainText(
      "its recorded worker is no longer running",
    );
    await expectRecoveryOffered(page);
    await expect(recoveryOf(page)).toContainText("It never settled.");
    await expect(other.getByRole("button", { disabled: true })).toHaveCount(0);

    // No fresh start of the story is accepted, whatever asks for it.
    expect(
      JSON.parse(
        (
          await accept(restarted, {
            ...launchRequest,
            identity: queuedIdentity,
            title: "Story A",
            workflow: "refinement",
          })
        ).body,
      ),
    ).toMatchObject({ kind: "failed", reason: "already-starting" });

    await projectTab(page, "Doughnut").click();
    await expect(recoveryOf(page)).toHaveCount(0);
    await projectTab(page, "Open Dough").click();
    await expectStaticallyProtected(takenStory);
    await expectRecoveryOffered(page);

    const second = await page.context().newPage();
    await openUntilRead(second);
    const secondTaken = parts(second).taken.getByRole("article", {
      name: "Story A",
    });
    await expectStaticallyProtected(secondTaken);
    await expectRecoveryOffered(second);

    await recoveryOf(second)
      .getByRole("button", { name: continueLabel })
      .click();
    expect((await settledOutcome(restarted, running.id)).kind).toBe("launched");
    await passCheckPace(second);
    await expect(storyCardSessions(secondTaken)).toHaveCount(1);
    await expect(await storyInspect(secondTaken)).toBeEnabled();
    await expect(recoveryOf(second)).toHaveCount(0);
    await passCheckPace(page);
    await expect(storyCardSessions(takenStory)).toHaveCount(1);
    await expect(takenStory).not.toContainText(needsReconciliation);

    expect(await attempts(restarted)).toEqual([
      expect.objectContaining({
        id: running.id,
        acceptedAt: running.acceptedAt,
        outcome: expect.objectContaining({ kind: "launched" }),
      }),
    ]);
    expect(await origin.takenProfiles()).toHaveLength(1);
    expect(worktrees(origin)).toHaveLength(1);
    // Both servers' synthetic `claude` keep this machine's one call log.
    expect(restarted.claudeLaunchCalls()).toHaveLength(1);
  } finally {
    await restarted.close();
  }
});

test("a story removed while its startup needs reconciliation keeps that recovery beside the project's actions, with no card locked", async ({
  page,
  dashboard,
  origin,
  github,
}) => {
  const push = origin.holdPushes();
  const { story, takenStory, other } = await openStories(page, origin);
  await startExecution(page, story);
  await expect.poll(() => push.isHeld(), { timeout: 30_000 }).toBe(true);
  const restarted = await restartAfterPush(dashboard, push, origin, github);
  try {
    await reloadUntilRead(page);
    await expectStaticallyProtected(takenStory);
    await removeQueuedStory(origin);
    await reloadUntilRead(page);
    await expect(
      parts(page).board.getByRole("article", { name: "Story A" }),
    ).toHaveCount(0);
    await expect(other.getByRole("button", { disabled: true })).toHaveCount(0);
    await expectRecoveryOffered(page);
    await recoveryOf(page)
      .getByRole("button", { name: `Recheck ${subject}` })
      .click();
    await expectRecoveryOffered(page);
    expect(restarted.claudeLaunchCalls()).toEqual([]);
  } finally {
    await restarted.close();
  }
});
