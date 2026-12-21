import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// Sessions a replaced runner held: observation of a stale-proof runner
// starts or replaces nothing, a third launch replaces it when recorded
// build proof differs, and unfinished sessions that runner last held are
// resumed onto the replacement through Recover's keep path without a
// Recover click. Same-build helper-proof survival lives in
// ./cursor-runner-helper-survival.spec.ts. Done / never-held / fail
// controls live in ./cursor-runner-replacement-controls.spec.ts.
import {
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { readCursorRunnerAddress } from "../../dashboard/server/hosts/cursor/runnerPaths.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import {
  parts,
  sessionEntriesIn,
  sessionEntryShowing,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { openRunningList } from "../../dashboard/test-support/runningCursorList.ts";
import {
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  holdSession,
  showPageWithTaken,
} from "../../dashboard/test-support/runningCursorSessionsPage.ts";
import {
  expectContinuationThroughScope,
  recordedScope,
} from "../../dashboard/test-support/support/cursorScopeAssertions.ts";
import { makeRecordedRunnerProofStale } from "../../dashboard/test-support/support/cursorRunnerRecordedAddress.ts";
import { expectNotAgentNotRunning } from "../../dashboard/test-support/support/cursorRunnerReplacement.ts";
import {
  agentCalls,
  cursorRecord,
  projectedSessions,
} from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  agentNotRunningLabel,
  keptRecords,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import {
  expect,
  test,
  workingCursorTest,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { openHeldCursorExecutions } from "../../dashboard/test-support/support/heldCursorExecutions.ts";
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";

workingCursorTest(
  "a stale-proof runner is read and joined for its held session, and observation starts or replaces nothing",
  async ({ page, dashboard, origin, cursor }) => {
    const pid = await holdSession(dashboard, cursor);
    await showPageWithTaken(page, origin);
    const runnerPid = readCursorRunnerAddress(dashboard.home)?.pid;
    expect(runnerPid).toBeGreaterThan(0);
    const calls = cursor.calls().length;
    const attaches = cursor.attaches().length;
    makeRecordedRunnerProofStale(dashboard.home);
    const shownTerminal = terminalPanel(page);
    const { region, heldRows } = await openRunningList(page);
    await expect(region).toContainText(
      `The ${hostName("cursor")} runner is running.`,
    );
    const row = heldRows(/Open Dough/);
    await expect(row).toContainText("working");
    await expect(shownTerminal).toHaveCount(0);
    expect(readCursorRunnerAddress(dashboard.home)?.pid).toBe(runnerPid);
    expect(cursor.calls()).toHaveLength(calls);
    expect(cursor.attaches()).toHaveLength(attaches);

    await row.click();
    await expect(terminalScreenParts(shownTerminal).rows).toContainText(
      "ctrl+c to stop",
    );
    expect(readCursorRunnerAddress(dashboard.home)?.pid).toBe(runnerPid);
    expect(cursor.calls()).toHaveLength(calls);
    expect(cursor.attaches()).toHaveLength(attaches);
    expect(cursor.attaches()[0]?.pid).toBe(pid);
  },
);

const replacementTest = test.extend({ cursorSubmitPaintMs: 300 });
replacementTest(
  "sessions a replaced runner last held are revived without Recover; the third launch stays running",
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
    const recordsBefore = keptRecords(dashboard.home);
    expect(recordsBefore).toHaveLength(2);
    const scoped = recordsBefore.find(
      (record) => record.session.sessionId === scopedId,
    );
    const other = recordsBefore.find(
      (record) => record.session.sessionId === otherId,
    );
    if (scoped === undefined || other === undefined) {
      throw new Error("Missing a held Cursor session.");
    }
    const scope = recordedScope(scoped);
    const workspace =
      scoped.session.host === "cursor" && scoped.session.location !== "cloud"
        ? scoped.session.continuation.workspace
        : "";
    const stalePid = readCursorRunnerAddress(dashboard.home)?.pid;
    expect(stalePid).toBeGreaterThan(0);
    const callsBefore = agentCalls(cursor);
    const attachesBefore = cursor.attaches().length;
    expect(attachesBefore).toBe(2);

    // Observation on the stale-proof runner: listing both held sessions
    // and joining one client starts or replaces nothing. A second Taken
    // Open terminal is incidental; call/attach counts already cover spawn.
    makeRecordedRunnerProofStale(dashboard.home);
    const running = await openRunningList(page);
    await expect(running.region).toContainText(
      `The ${hostName("cursor")} runner is running.`,
    );
    await expect(running.heldRows(/Open Dough/)).toHaveCount(2);
    await expect(terminalPanel(page)).toHaveCount(0);
    await running.button.click();
    await expect(running.sidebar).toBeHidden();
    const entries = sessionEntriesIn(parts(page).taken);
    await expect(entries).toHaveCount(2);
    const scopedEntry = sessionEntryShowing(parts(page).taken, scopedId);
    const otherEntry = sessionEntryShowing(parts(page).taken, otherId);
    const panel = terminalPanel(page);
    await openCurrentTakenTerminal(scopedEntry);
    await expect(terminalScreenParts(panel).rows).toContainText(
      "Add a follow-up",
    );
    await closeSidePanel(panel);
    await expect(panel).toHaveCount(0);
    expect(readCursorRunnerAddress(dashboard.home)?.pid).toBe(stalePid);
    expect(agentCalls(cursor)).toEqual(callsBefore);
    expect(cursor.attaches()).toHaveLength(attachesBefore);

    // A third launch is new work: it replaces the stale runner first, then
    // unfinished last-held sessions resume onto the replacement without
    // Recover (fake-Cursor uses two unfinished for the five-session journey).
    const launch = await openProjectLaunch(page, "Open Dough", "cursor");
    await launch.fillDraft("trigger replacement of the stale runner");
    await launch.start();
    await expect
      .poll(() => keptRecords(dashboard.home).length, { timeout: launchWaitMs })
      .toBe(3);
    const thirdSessionId = keptRecords(dashboard.home).find(
      (record) =>
        record.session.host === "cursor" &&
        record.session.location !== "cloud" &&
        record.session.sessionId !== scopedId &&
        record.session.sessionId !== otherId,
    )?.session.sessionId;
    if (thirdSessionId === undefined) {
      throw new Error("Missing the new Cursor session.");
    }
    expect(thirdSessionId).not.toBe(scopedId);
    expect(thirdSessionId).not.toBe(otherId);
    await expect
      .poll(
        () =>
          cursor.attaches().filter((each) => each.sessionId === thirdSessionId)
            .length,
        { timeout: launchWaitMs },
      )
      .toBe(1);
    if ((await panel.count()) > 0) {
      await closeSidePanel(panel);
      await expect(panel).toHaveCount(0);
    }
    const replacement = readCursorRunnerAddress(dashboard.home);
    expect(replacement?.pid).not.toBe(stalePid);
    expect(replacement?.buildId).toBeTruthy();
    expect(replacement?.buildId).not.toBe("stale-build");

    const recordsAfter = keptRecords(dashboard.home);
    expect(recordsAfter).toHaveLength(3);
    for (const before of recordsBefore) {
      const after = recordsAfter.find(
        (record) => record.session.sessionId === before.session.sessionId,
      );
      expect(after?.session).toEqual(before.session);
      expect(after?.launchedAt).toBe(before.launchedAt);
      expect(after?.doneAt).toBeUndefined();
      expect(after?.completion).toBeUndefined();
    }

    await expect
      .poll(
        () =>
          cursor
            .attaches()
            .filter(
              (each) =>
                each.sessionId === scopedId || each.sessionId === otherId,
            ).length,
        { timeout: launchWaitMs },
      )
      .toBe(attachesBefore + 2);

    await reloadUntilRead(page);
    await expect(entries).toHaveCount(3);
    for (const [entry, sessionId] of [
      [scopedEntry, scopedId],
      [otherEntry, otherId],
    ] as const) {
      await expect(entry.getByRole("button", { name: "Recover" })).toHaveCount(
        0,
      );
      await expectNotAgentNotRunning(entry);
      const answer = await projectedSessions(page);
      expect(cursorRecord(answer, sessionId)?.sessionState.label).not.toBe(
        agentNotRunningLabel,
      );
    }
    const thirdEntry = entries.filter({ hasText: thirdSessionId });
    await expect(
      thirdEntry.getByRole("button", { name: "Recover" }),
    ).toHaveCount(0);

    const revived = cursor
      .attaches()
      .filter((each) => each.sessionId === scopedId)
      .at(-1);
    expect(revived?.sessionId).toBe(scopedId);
    expectContinuationThroughScope(revived, scope);
    expect(revived?.args).toEqual(["--cwd", workspace, "--resume", scopedId]);

    const runningAgain = await openRunningList(page);
    await expect(runningAgain.region).toContainText(
      `The ${hostName("cursor")} runner is running.`,
    );
    await expect(runningAgain.heldRows(/Open Dough/)).toHaveCount(3);
  },
);
