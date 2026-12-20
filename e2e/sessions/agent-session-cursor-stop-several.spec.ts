// Stopping one of several held Cursor sessions leaves the others
// running under Running GraphBuild sessions. Confirmed stop lives in
// ./agent-session-cursor-stop.spec.ts. Unconfirmed-stop journeys live
// in ./agent-session-cursor-stop-unconfirmed.spec.ts.
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import { sessionAction } from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";
import {
  entryShowing,
  expectSessionReads,
  workingByCardBorder,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openRunningList } from "../../dashboard/test-support/runningCursorList.ts";
import {
  closeTerminal,
  terminalPanel,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  launchSecondHeldSession,
  startScopedCursorExecution,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import {
  expect,
  workingCursorTest,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { processRunning } from "../../dashboard/test-support/support/processGroup.ts";

workingCursorTest(
  `Stop on one of several held Cursor sessions ends only that client and leaves the others running under Running ${hostName("cursor")} sessions`,
  async ({ page, dashboard, origin, cursor }) => {
    await startScopedCursorExecution(page, origin, cursor, dashboard.home);
    const scopedId = cursor.attaches()[0]?.sessionId;
    if (scopedId === undefined) {
      throw new Error("Cursor did not start a terminal client.");
    }
    const otherId = await launchSecondHeldSession(
      page,
      origin,
      cursor,
      dashboard.home,
    );
    expect(otherId).not.toBe(scopedId);
    const panel = terminalPanel(page);
    if ((await panel.count()) > 0) await closeTerminal(panel);

    const entries = sessionEntriesIn(parts(page).taken);
    await expect(entries).toHaveCount(2);
    const scopedEntry = entryShowing(entries, scopedId);
    const otherEntry = entryShowing(entries, otherId);
    const scopedAttach = cursor
      .attaches()
      .find((each) => each.sessionId === scopedId);
    const otherAttach = cursor
      .attaches()
      .find((each) => each.sessionId === otherId);
    expect(scopedAttach).toBeDefined();
    expect(otherAttach).toBeDefined();
    const otherPid = otherAttach?.pid ?? 0;
    expect(processRunning(otherPid)).toBe(true);

    const heldRows = (await openRunningList(page)).heldRows(/Open Dough/);
    await expect(heldRows).toHaveCount(2);

    await (await sessionAction(scopedEntry, "Stop")).click();
    await expect(scopedEntry).toContainText("Session stopped.");
    await expect
      .poll(() => cursor.signals(scopedAttach?.pid ?? 0))
      .toContain("SIGHUP");
    expect(processRunning(otherPid)).toBe(true);
    expect(cursor.signals(otherPid)).not.toContain("SIGHUP");

    await expect(heldRows).toHaveCount(1);
    await expectSessionReads(otherEntry, workingByCardBorder);
    expect(processRunning(otherPid)).toBe(true);
  },
);
