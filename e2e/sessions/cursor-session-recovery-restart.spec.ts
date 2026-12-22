// Machine-restart shape, end to end: the runner is killed with its
// address left stale (dead pid, freed port), reopening reads the scoped
// recorded session as not running and starts nothing, and the next
// new-work path starts a current runner and holds that previously held
// unfinished session again without Recover. Deterministic fake-Cursor
// proof only: real `cursor-agent` resumption after a real runner kill and
// after a real machine reboot, with a scoped session, remains pending
// native verification under ADR 0005 and is claimed nowhere here.
import { cursorRunnerSentence } from "../../dashboard/src/cursorRunnerSessions.ts";
import { readCursorRunnerAddress } from "../../dashboard/server/hosts/cursor/runnerPaths.ts";
import {
  entryShowing,
  parts,
  sessionStateOf,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  agentCalls,
  expectReadingWithoutScreenLabel,
} from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  expectContinuationThroughScope,
  recordedScope,
} from "../../dashboard/test-support/support/cursorScopeAssertions.ts";
import { killCursorRunnerLeavingAddress } from "../../dashboard/test-support/support/cursorRunnerRecordedAddress.ts";
import {
  agentNotRunningLabel,
  keptRecords,
  startScopedCursorExecution,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";

test.use({ cursorSubmitPaintMs: 300 });

test("runner killed with its address left stale: reopening starts nothing and new work revives the prior unfinished session without Recover", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await startScopedCursorExecution(page, origin, cursor, dashboard.home);
  const [record] = keptRecords(dashboard.home);
  if (
    record?.session.host !== "cursor" ||
    record.session.location === "cloud"
  ) {
    throw new Error("Missing a held Cursor session.");
  }
  const priorId = record.session.sessionId;
  const scope = recordedScope(record);
  const workspace = record.session.continuation.workspace;
  const calls = agentCalls(cursor);
  const attaches = cursor.attaches().length;

  const stale = await killCursorRunnerLeavingAddress(dashboard.home);

  // Reopening the dashboard only reads: the session stands as its
  // launch record, not running with Recover offered, and the stale
  // address, the dead runner, and the agent are all left untouched.
  await reloadUntilRead(page);
  const entry = sessionEntriesIn(parts(page).taken);
  await expect(entry).toHaveCount(1);
  await expectReadingWithoutScreenLabel(
    entry,
    cursorRunnerSentence("not-running"),
  );
  await expect(entry.getByRole("button", { name: "Recover" })).toHaveCount(1);
  expect(readCursorRunnerAddress(dashboard.home)).toEqual(stale);
  expect(agentCalls(cursor)).toEqual(calls);
  expect(cursor.attaches()).toHaveLength(attaches);

  // New work starts a current runner and revives the prior unfinished
  // last-held session without a Recover click.
  const launch = await openProjectLaunch(page, "Open Dough", "cursor");
  await launch.fillDraft(
    "new work after dead runner should revive prior session",
  );
  await launch.start();
  await expect
    .poll(
      () =>
        cursor.attaches().some((each) => each.sessionId !== priorId) ? 1 : 0,
      { timeout: launchWaitMs },
    )
    .toBe(1);
  const newWorkSessionId = cursor
    .attaches()
    .find((each) => each.sessionId !== priorId)?.sessionId;
  if (newWorkSessionId === undefined) {
    throw new Error("Missing the new Cursor session.");
  }
  expect(newWorkSessionId).not.toBe(priorId);

  const fresh = readCursorRunnerAddress(dashboard.home);
  expect(fresh?.pid).not.toBe(stale.pid);
  expect(fresh?.buildId).toBeTruthy();

  await expect
    .poll(
      () =>
        cursor.attaches().filter((each) => each.sessionId === priorId).length,
      { timeout: launchWaitMs },
    )
    .toBe(attaches + 1);

  await reloadUntilRead(page);
  const prior = entryShowing(sessionEntriesIn(parts(page).taken), priorId);
  await expect(prior.getByRole("button", { name: "Recover" })).toHaveCount(0);
  await expect(sessionStateOf(prior)).not.toHaveText(agentNotRunningLabel);
  await expect(sessionStateOf(prior)).not.toHaveText(
    cursorRunnerSentence("not-running"),
  );

  const resumed = cursor
    .attaches()
    .filter((each) => each.sessionId === priorId)
    .at(-1);
  expect(resumed?.sessionId).toBe(priorId);
  expect(resumed?.args).toEqual(["--cwd", workspace, "--resume", priorId]);
  expectContinuationThroughScope(resumed, scope);
});
