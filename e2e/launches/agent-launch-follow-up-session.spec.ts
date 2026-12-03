// The Follow up journey on a Taken story: a Done session that still opens its
// terminal offers no Follow up until its conversation is confirmed
// unavailable; the selected story's Follow up in the Dashboard actions then
// starts a new session under the published story. Which sessions offer Follow
// up and the context each names are mounted in
// ../../dashboard/frontend-tests/launches/follow-up-availability.spec.ts and
// ../../dashboard/frontend-tests/launches/selected-taken-follow-up.spec.ts.
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { openTerminalControl } from "../../dashboard/test-support/terminalScreenPage.ts";
import { selectedTakenFollowUp } from "../../dashboard/test-support/storyCardControls.ts";
import {
  sessionStateOf,
  shownDoneSessionEntriesOf,
  standaloneSessionName,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openTakenBacklog } from "../../dashboard/test-support/launchStoryCardPage.ts";
import { listed } from "../../dashboard/test-support/recentlyDoneColumn.ts";
import { stored } from "../../dashboard/test-support/support/codexLaunch.ts";
import {
  quietSession,
  quietTitle,
} from "../../dashboard/test-support/support/followUpSources.ts";
import {
  takenIdentity,
  takenStory,
} from "../../dashboard/test-support/launchJourney.ts";
import { sessionFollowUpPage } from "../../dashboard/test-support/support/sessionFollowUpPage.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";

test.use({ projectFolders: ["open-dough"] });

test("a Done session offers Follow up once its conversation is confirmed unavailable, and the selected Taken story's Follow up starts a new session under its published story", async ({
  page,
  dashboard,
  launchJourney,
}) => {
  const sessionId = listed(dashboard, Date.now(), quietTitle, 10 * 60_000);
  keepLaunchRecords(dashboard, [
    quietSession(sessionId, new Date(Date.now() - 120_000), takenIdentity),
  ]);
  await openTakenBacklog(page, launchJourney);
  const board = sessionFollowUpPage(page);
  const card = board.taken(takenStory);
  const entry = (await shownDoneSessionEntriesOf(page, takenStory)).and(
    // An ad hoc session names the instruction it was started with.
    page.getByRole("article", {
      name: standaloneSessionName("Ad hoc", quietTitle),
      exact: true,
    }),
  );

  await test.step("the session that still opens its terminal offers no Follow up, nor does its story", async () => {
    await expect(openTerminalControl(entry)).toBeVisible();
    await expect(board.followUp(entry, quietTitle)).toHaveCount(0);
    await expect(await selectedTakenFollowUp(card)).toHaveCount(0);
  });

  await test.step("once its conversation is confirmed unavailable, Follow up replaces Open terminal", async () => {
    dashboard.claudeSessionBecomes(sessionId, "forgotten");
    await page.reload();
    await shownDoneSessionEntriesOf(page, takenStory);
    await expect(board.followUp(entry, quietTitle)).toBeVisible();
    await expect(openTerminalControl(entry)).toHaveCount(0);
    await board.followUp(entry, quietTitle).click();
    await expect(board.context).toContainText([
      `Original request: ${quietTitle}`,
    ]);
    await page.keyboard.press("Escape");
    await expect(board.dialog).toHaveCount(0);
  });

  await test.step("the selected story's Follow up starts a new session listed on the same card", async () => {
    dashboard.claudeScenario("launched");
    await (await selectedTakenFollowUp(card)).click();
    await expect(board.context).toHaveText(["Status: Taken"]);
    await board.submit("Check the cache");
    await expect(board.openedSessions(card)).toHaveCount(1, {
      timeout: launchWaitMs,
    });
    const started = stored(dashboard.home).find(
      (record) => record.session.sessionId !== sessionId,
    );
    expect(started?.request).toMatchObject({ storyIdentity: takenIdentity });
    expect(dashboard.claudeListing()).toContainEqual(
      expect.objectContaining({ sessionId: started?.session.sessionId }),
    );
    expect(dashboard.claudeLaunches()[0]?.instruction).toContain(
      "- Status: Taken",
    );
    await expect(sessionStateOf(entry)).toHaveText("Done");
  });
});
