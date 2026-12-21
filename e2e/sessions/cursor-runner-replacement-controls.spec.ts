// Replacement revive controls: finished and never-held last-held keys are
// not started; one failing revive leaves Recover on that entry while
// siblings resume. Companion to ./cursor-runner-replacement.spec.ts.
import path from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { hangupCursorClient } from "../../dashboard/server/hosts/cursor/runnerClient.ts";
import { readCursorRunnerAddress } from "../../dashboard/server/hosts/cursor/runnerPaths.ts";
import {
  entryShowing,
  shownDoneSessionEntriesOf,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { makeRecordedRunnerProofStale } from "../../dashboard/test-support/support/cursorRunnerRecordedAddress.ts";
import {
  doneSessionId,
  expectNotAgentNotRunning,
  failSessionId,
  writeLastHeld,
} from "../../dashboard/test-support/support/cursorRunnerReplacement.ts";
import { expectReadingWithoutScreenLabel } from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  agentNotRunningLabel,
  keptRecords,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import { openHeldCursorExecutions } from "../../dashboard/test-support/support/heldCursorExecutions.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { keepMoreLaunchRecordsBesideServer } from "../../dashboard/test-support/support/launchStore.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";

const replacementTest = test.extend({ cursorSubmitPaintMs: 300 });
replacementTest(
  "done, never-held, and one failing revive leave Recover only where revival failed",
  async ({ page, dashboard, origin, cursor }) => {
    const [scopedId, otherId] = await openHeldCursorExecutions(
      page,
      dashboard,
      origin,
      cursor,
      [{ story: storyA, model: "gpt-5.2" }, { story: storyB }],
    );
    if (scopedId === undefined || otherId === undefined) {
      throw new Error("Missing a held Cursor session.");
    }
    expect(otherId).not.toBe(scopedId);
    const records = keptRecords(dashboard.home);
    const scoped = records.find(
      (record) => record.session.sessionId === scopedId,
    );
    const other = records.find(
      (record) => record.session.sessionId === otherId,
    );
    if (
      scoped?.session.host !== "cursor" ||
      scoped.session.location === "cloud" ||
      other?.session.host !== "cursor" ||
      other.session.location === "cloud"
    ) {
      throw new Error("Missing a held Cursor session.");
    }

    // Hangup removes this unfinished session from last-held. Its record
    // stays kept and replacement must leave it stopped.
    await hangupCursorClient(other.session, dashboard.home);

    // A finished session in a workspace that still exists, and an
    // unfinished one whose saved workspace is gone.
    const doneRecord = makeMe.aLaunchRecord
      .adHoc({
        instruction: "Finish the report.",
        title: "Finished session",
        storyIdentity: storyB.identity,
      })
      .inCursorSession({
        sessionId: doneSessionId,
        continuation: { workspace: other.session.continuation.workspace },
      })
      .launchedAt(new Date(Date.now() - 120_000).toISOString())
      .markedDoneAt(new Date(Date.now() - 60_000).toISOString())
      .please();
    const missingWorkspace = path.join(
      dashboard.home,
      "missing-revive-workspace",
      failSessionId,
    );
    const failRecord = makeMe.aLaunchRecord
      .adHoc({
        instruction: "Keep going.",
        title: "Failing revival",
        storyIdentity: storyB.identity,
      })
      .inCursorSession({
        sessionId: failSessionId,
        continuation: { workspace: missingWorkspace },
      })
      .launchedAt(new Date(Date.now() - 90_000).toISOString())
      .please();
    // The page may still be noting its held starts reconciled, which
    // rewrites these records too.
    await keepMoreLaunchRecordsBesideServer(dashboard.home, [
      doneRecord,
      failRecord,
    ]);
    // last-held names the still-revivable scoped session, a finished one,
    // and a failing workspace — not the hung-up never-held session.
    writeLastHeld(dashboard.home, [
      `cursor:${scopedId}`,
      `cursor:${doneSessionId}`,
      `cursor:${failSessionId}`,
    ]);

    const scopedAttachesBeforeReplace = cursor
      .attaches()
      .filter((each) => each.sessionId === scopedId).length;
    const neverHeldAttachesBeforeReplace = cursor
      .attaches()
      .filter((each) => each.sessionId === otherId).length;

    const stalePid = readCursorRunnerAddress(dashboard.home)?.pid;
    expect(stalePid).toBeGreaterThan(0);
    makeRecordedRunnerProofStale(dashboard.home);
    const known = new Set(
      keptRecords(dashboard.home).map((record) => record.session.sessionId),
    );
    const launch = await openProjectLaunch(page, "Open Dough", "cursor");
    await launch.fillDraft("replace after done and fail controls");
    await launch.start();
    await expect
      .poll(
        () =>
          keptRecords(dashboard.home).some(
            (record) => !known.has(record.session.sessionId),
          ),
        { timeout: launchWaitMs },
      )
      .toBe(true);
    const thirdSessionId = keptRecords(dashboard.home).find(
      (record) =>
        record.session.host === "cursor" &&
        record.session.location !== "cloud" &&
        !known.has(record.session.sessionId),
    )?.session.sessionId;
    if (thirdSessionId === undefined) {
      throw new Error("Missing the new Cursor session.");
    }
    expect(known.has(thirdSessionId)).toBe(false);
    await expect
      .poll(
        () =>
          cursor.attaches().filter((each) => each.sessionId === thirdSessionId)
            .length,
        { timeout: launchWaitMs },
      )
      .toBe(1);

    const replacement = readCursorRunnerAddress(dashboard.home);
    expect(replacement?.pid).toBeGreaterThan(0);
    expect(replacement?.pid).not.toBe(stalePid);
    await expect
      .poll(
        () =>
          cursor.attaches().filter((each) => each.sessionId === scopedId)
            .length,
        { timeout: launchWaitMs },
      )
      .toBe(scopedAttachesBeforeReplace + 1);

    await reloadUntilRead(page);
    const entries = sessionEntriesIn(parts(page).taken);
    const revived = entryShowing(entries, scopedId);
    const neverHeld = entryShowing(entries, otherId);
    const failed = entryShowing(entries, failSessionId);
    await expect(revived.getByRole("button", { name: "Recover" })).toHaveCount(
      0,
    );
    await expectNotAgentNotRunning(revived);
    await expectReadingWithoutScreenLabel(neverHeld, agentNotRunningLabel);
    await expect(
      neverHeld.getByRole("button", { name: "Recover" }),
    ).toHaveCount(1);
    await expectReadingWithoutScreenLabel(failed, agentNotRunningLabel);
    await expect(failed.getByRole("button", { name: "Recover" })).toHaveCount(
      1,
    );
    await expect(
      await shownDoneSessionEntriesOf(page, storyB.title, doneSessionId),
    ).toHaveCount(1);
    expect(
      cursor.attaches().some((each) => each.sessionId === failSessionId),
    ).toBe(false);
    expect(
      cursor.attaches().some((each) => each.sessionId === doneSessionId),
    ).toBe(false);
    // Never-held: no additional attach beyond the original before hangup.
    expect(
      cursor.attaches().filter((each) => each.sessionId === otherId),
    ).toHaveLength(neverHeldAttachesBeforeReplace);
  },
);
