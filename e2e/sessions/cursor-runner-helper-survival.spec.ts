import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// A same-build runner whose helper proof alone drifted keeps its held
// sessions running when another Cursor session starts. Stale-build
// observation and replacement recovery live in
// ./cursor-runner-replacement.spec.ts.
import { existsSync } from "node:fs";
import path from "node:path";
import {
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { readCursorRunnerAddress } from "../../dashboard/server/hosts/cursor/runnerPaths.ts";
import { cursorRunnerSpawnHelper } from "../../dashboard/server/hosts/cursor/runnerSpawnHelper.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { openRunningList } from "../../dashboard/test-support/runningCursorList.ts";
import { makeRecordedHelperProofMissing } from "../../dashboard/test-support/support/cursorRunnerRecordedAddress.ts";
import { keptRecords } from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import { openHeldCursorExecutions } from "../../dashboard/test-support/support/heldCursorExecutions.ts";
import {
  expect,
  workingCursorTest,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { processRunning } from "../../dashboard/test-support/support/processGroup.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";

workingCursorTest(
  "a same-build runner whose helper proof drifted keeps held sessions running when another Cursor session starts",
  async ({ page, dashboard, origin, cursor }) => {
    workingCursorTest.skip(
      cursorRunnerSpawnHelper() === undefined,
      "this install's node-pty ships no separate terminal helper",
    );
    const [firstId, secondId] = await openHeldCursorExecutions(
      page,
      dashboard,
      origin,
      cursor,
      [{ story: storyA, model: "gpt-5.2" }, { story: storyB }],
    );
    if (firstId === undefined || secondId === undefined) {
      throw new Error("Missing a held Cursor session.");
    }
    expect(secondId).not.toBe(firstId);
    const heldPids = cursor.attaches().map((each) => each.pid);
    expect(heldPids).toHaveLength(2);
    const runnerBefore = readCursorRunnerAddress(dashboard.home);
    expect(runnerBefore?.pid).toBeGreaterThan(0);
    expect(runnerBefore?.spawnHelper).toBeTruthy();
    expect(existsSync(runnerBefore?.spawnHelper ?? "")).toBe(true);

    makeRecordedHelperProofMissing(
      dashboard.home,
      path.join(dashboard.home, "missing-spawn-helper"),
    );

    const running = await openRunningList(page);
    await expect(running.region).toContainText(
      `The ${hostName("cursor")} runner is running.`,
    );
    await expect(running.heldRows(/Open Dough/)).toHaveCount(2);
    expect(readCursorRunnerAddress(dashboard.home)?.pid).toBe(
      runnerBefore?.pid,
    );
    for (const pid of heldPids) expect(processRunning(pid)).toBe(true);

    const known = new Set(
      keptRecords(dashboard.home).map((record) => record.session.sessionId),
    );
    const launch = await openProjectLaunch(page, "Open Dough", "cursor");
    await launch.fillDraft("start another session after helper proof drifted");
    await launch.start();
    await expect
      .poll(() => keptRecords(dashboard.home).length, {
        timeout: launchWaitMs,
      })
      .toBe(3);
    const thirdSessionId = keptRecords(dashboard.home).find(
      (record) =>
        record.session.host === "cursor" &&
        !known.has(record.session.sessionId),
    )?.session.sessionId;
    if (thirdSessionId === undefined) {
      throw new Error("Missing the new Cursor session.");
    }
    expect(thirdSessionId).not.toBe(firstId);
    expect(thirdSessionId).not.toBe(secondId);
    await expect
      .poll(
        () =>
          cursor.attaches().filter((each) => each.sessionId === thirdSessionId)
            .length,
        { timeout: launchWaitMs },
      )
      .toBe(1);

    const panel = terminalPanel(page);
    if ((await panel.count()) > 0) {
      await closeSidePanel(panel);
      await expect(panel).toHaveCount(0);
    }
    expect(readCursorRunnerAddress(dashboard.home)?.pid).toBe(
      runnerBefore?.pid,
    );
    for (const pid of heldPids) expect(processRunning(pid)).toBe(true);
    expect(cursor.attaches()).toHaveLength(3);
    // Sidebar stayed open from the earlier Running GraphBuild sessions read;
    // wait for the new session to join the two held rows there.
    await expect(running.heldRows(/Open Dough/)).toHaveCount(3);
    for (const pid of heldPids) expect(processRunning(pid)).toBe(true);
  },
);
