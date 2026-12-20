// An unconfirmed stop on a held Cursor session, at the real page/server
// boundary with the fake Cursor runner. The runner cannot be reached, the
// session is already locally done, or the runner still holds the session
// past confirmation. The retained explanation names that remaining state
// and says GraphBuild. Confirmed stop lives in
// ./agent-session-cursor-stop.spec.ts. Stopping one of several held
// sessions lives in ./agent-session-cursor-stop-several.spec.ts.

import { sessionAction } from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";
import {
  closeTerminal,
  terminalPanel,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import { cursorRunnerSentence } from "../../dashboard/src/cursorRunnerSessions.ts";
import type { Page } from "@playwright/test";
import {
  workingByCardBorder,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expectCurrentTakenTerminalOffered } from "../../dashboard/test-support/currentTakenTerminal.ts";
import {
  holdRunnerSessionsReads,
  rekeepKeptCursorSession,
} from "../../dashboard/test-support/support/cursorRunnerHeldReads.ts";
import {
  locallyDoneOnTakenStory,
  markLocallyDone,
} from "../../dashboard/test-support/support/cursorLocalDone.ts";
import {
  entryWithRunnerUnreachable,
  expectBlockThenAdmitReplacement,
  expectRetainedUnconfirmed,
} from "../../dashboard/test-support/support/cursorUnconfirmedStop.ts";
import {
  expectNormalizedReading,
  instruction,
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
  "an unconfirmed stop names the remaining state, is retained on the record, preserves recovery, blocks a replacement in the same workspace, and admits one only on explicit override",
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
      await expect(again).toContainText(cursorRunnerSentence("unreachable"));
      await expect(await sessionAction(again, "Stop")).toHaveCount(1);

      await (await sessionAction(again, "Stop")).click();

      const record = await expectRetainedUnconfirmed(
        again,
        dashboard.home,
        sessionId,
        "the hangup could not be delivered to the GraphBuild runner",
        "may still be held and working",
      );
      expect(record.doneAt).toBeUndefined();
      // Reopen and recovery are preserved.
      await expectCurrentTakenTerminalOffered(again);
      await expect(again.getByRole("button", { name: "Recover" })).toHaveCount(
        1,
      );

      await expectBlockThenAdmitReplacement(page, dashboard.home);
    } finally {
      await release();
    }
  },
);

workingCursorTest(
  "an unconfirmed stop on a locally done Cursor session retains its explanation on the done record, blocks a replacement in the same workspace, and admits one only on explicit override",
  async ({ page, dashboard, origin, cursor }) => {
    const entry = await openTakenCursorSession(page, origin);
    const sessionId = cursor.attaches()[0]?.sessionId;
    if (sessionId === undefined) {
      throw new Error("Cursor did not start a terminal client.");
    }
    await closeOpenTerminal(page);
    await expectNormalizedReading(entry, workingByCardBorder, false);

    const recent = await markLocallyDone(page, instruction, entry);
    expect(keptRecord(dashboard.home).doneAt).toBeDefined();
    await expect(await sessionAction(recent, "Stop")).toHaveCount(1);

    const { entry: again, release } = await entryWithRunnerUnreachable(
      page,
      dashboard.home,
      () => locallyDoneOnTakenStory(page, instruction),
    );
    try {
      await expect(again).toContainText(cursorRunnerSentence("unreachable"));
      await expect(await sessionAction(again, "Stop")).toHaveCount(1);

      await (await sessionAction(again, "Stop")).click();

      const record = await expectRetainedUnconfirmed(
        again,
        dashboard.home,
        sessionId,
        "the hangup could not be delivered to the GraphBuild runner",
        "may still be held and working",
      );
      expect(record.doneAt).toBeDefined();

      await expectBlockThenAdmitReplacement(page, dashboard.home);
    } finally {
      await release();
    }
  },
);

workingCursorTest(
  "a stop the GraphBuild runner still holds past confirmation reads unconfirmed with the remaining state named and retains its explanation",
  async ({ page, dashboard, origin, cursor }) => {
    // The runner stand-in is installed before the session opens, so the
    // stop's confirmation reads pass through it; holding them while the
    // runner keeps this session again has it held before the first read
    // is answered, and still held past the confirmation deadline.
    // (Freezing the held client with SIGSTOP cannot show this: the
    // runner ends its tracking on hangup whether or not the frozen
    // client has exited, so its next read already finds nothing held.)
    const gate = await holdRunnerSessionsReads(dashboard);
    try {
      const entry = await openTakenCursorSession(page, origin);
      const sessionId = cursor.attaches()[0]?.sessionId;
      if (sessionId === undefined) {
        throw new Error("Cursor did not start a terminal client.");
      }
      await closeOpenTerminal(page);
      await expectNormalizedReading(entry, workingByCardBorder, false);
      const client = cursor.attaches()[0];
      expect(client).toBeDefined();

      gate.hold();
      try {
        await (await sessionAction(entry, "Stop")).click();
        // The held client's signal log proves the hangup reached it; the
        // runner keeping this same session again (its keep answer, as
        // recovery asks for) then lands before the held confirmation
        // read is forwarded, so that read already finds it held.
        await expect
          .poll(() => cursor.signals(client?.pid ?? 0), {
            timeout: 5_000,
            intervals: [25, 50, 100, 200],
          })
          .toContain("SIGHUP");
        const kept = await rekeepKeptCursorSession(dashboard.home);
        expect(kept.kind).toBe("kept");
        expect(cursor.attaches()).toHaveLength(2);
      } finally {
        gate.release();
      }
      const record = await expectRetainedUnconfirmed(
        entry,
        dashboard.home,
        sessionId,
        "the GraphBuild runner still holds this session",
        "may still be working",
      );
      expect(record.doneAt).toBeUndefined();
    } finally {
      await gate.close();
    }
  },
);
