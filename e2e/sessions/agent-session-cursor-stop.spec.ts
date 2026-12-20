// Stop on a held Cursor session, at the real page/server boundary with
// the fake Cursor runner: a confirmed stop ends the held client through
// the runner and reads stopped with the record un-done, and a later
// confirmed stop clears a retained unconfirmed stop. Unconfirmed-stop
// journeys live in ./agent-session-cursor-stop-unconfirmed.spec.ts.
// Stopping one of several held sessions lives in
// ./agent-session-cursor-stop-several.spec.ts.

import { sessionAction } from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";
import {
  closeTerminal,
  terminalPanel,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import type { Page } from "@playwright/test";
import {
  expectSessionReads,
  workingByCardBorder,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { expectCurrentTakenTerminalOffered } from "../../dashboard/test-support/currentTakenTerminal.ts";
import { entryWithRunnerUnreachable } from "../../dashboard/test-support/support/cursorUnconfirmedStop.ts";
import {
  expectNormalizedReading,
  openTakenCursorSession,
} from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  expect,
  keptRecord,
  workingCursorTest,
} from "../../dashboard/test-support/support/cursorStart.ts";
// The launch presents the session's terminal beside the entry; closing
// that panel leaves the kept client held and the entry clickable.
const closeOpenTerminal = (page: Page) => closeTerminal(terminalPanel(page));

workingCursorTest(
  "Stop on an active working Cursor session ends the held fake client, reads stopped, and keeps the record un-done with reopen offered",
  async ({ page, dashboard, origin, cursor }) => {
    const entry = await openTakenCursorSession(page, origin);
    await closeOpenTerminal(page);
    await expectNormalizedReading(entry, workingByCardBorder, false);
    const client = cursor.attaches()[0];
    expect(client).toBeDefined();
    await expect(await sessionAction(entry, "Stop")).toHaveCount(1);
    // Mark as done stays a separate action; Stop is not it. An active
    // unreported session now also offers the local Mark as done (slice 3),
    // independently of Stop.
    await expect(await sessionAction(entry, "Mark as done")).toHaveCount(1);

    await (await sessionAction(entry, "Stop")).click();

    await expect(entry).toContainText("Session stopped.");
    await expect
      .poll(() => cursor.signals(client?.pid ?? 0))
      .toContain("SIGHUP");
    const record = keptRecord(dashboard.home);
    expect(record.doneAt).toBeUndefined();
    expect(record.stopUnconfirmed).toBeUndefined();
    expect(record.session.sessionId).toBe(client?.sessionId);
    // The entry now reads the agent not running, and reopen/recovery stay
    // offered for the saved conversation.
    await reloadUntilRead(page);
    const again = sessionEntriesIn(parts(page).taken);
    await expect(again).toHaveCount(1);
    await expect(again).toContainText("The agent is not running.");
    await expectCurrentTakenTerminalOffered(again);
    await expect(again.getByRole("button", { name: "Recover" })).toHaveCount(1);
    expect(keptRecord(dashboard.home).doneAt).toBeUndefined();
  },
);

workingCursorTest(
  "a later confirmed stop clears a retained unconfirmed stop",
  async ({ page, dashboard, origin, cursor }) => {
    const entry = await openTakenCursorSession(page, origin);
    const sessionId = cursor.attaches()[0]?.sessionId;
    if (sessionId === undefined) {
      throw new Error("Cursor did not start a terminal client.");
    }
    await closeOpenTerminal(page);
    await expectNormalizedReading(entry, workingByCardBorder, false);
    const { entry: again, release } = await entryWithRunnerUnreachable(
      page,
      dashboard.home,
      () => sessionEntriesIn(parts(page).taken),
    );
    try {
      await (await sessionAction(again, "Stop")).click();
      await expect(again).toContainText("Stop unconfirmed");
      expect(keptRecord(dashboard.home).stopUnconfirmed).toContain(
        "Stop unconfirmed",
      );
      // Recovery resumes the held client once the runner can be reached
      // again, and a stop the runner then confirms clears the retention.
      await release();
      await again.getByRole("button", { name: "Recover" }).click();
      await expectSessionReads(again, workingByCardBorder, { timeout: 30_000 });
      await (await sessionAction(again, "Stop")).click();
      await expect(again).toContainText("Session stopped.");
      const record = keptRecord(dashboard.home);
      expect(record.session.sessionId).toBe(sessionId);
      expect(record.stopUnconfirmed).toBeUndefined();
      expect(record.doneAt).toBeUndefined();
    } finally {
      await release().catch(() => undefined);
    }
  },
);
