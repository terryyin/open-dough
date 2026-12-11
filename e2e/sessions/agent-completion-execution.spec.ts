// The execution-to-wrap-up continuation uses the installed report and real retained card.
import { launchResultSchema } from "../../dashboard/src/launchOutcome.ts";
import type { submitCompletion } from "../../dashboard/server/completionReporting.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  test,
  expect,
} from "../../dashboard/test-support/support/cursorStart.ts";
import {
  launch,
  recordsOf,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  queuedIdentity,
  queuedTitle,
} from "../../dashboard/test-support/support/startOrigin.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  parts,
  sessionUnreadReportOf,
  shownDoneSessionEntriesOf,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import { markDone } from "../../dashboard/test-support/support/markDone.ts";
import {
  openUntilRead,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { openTerminalControl } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  currentTakenTerminalControl,
  expectCurrentTakenTerminalOffered,
} from "../../dashboard/test-support/currentTakenTerminal.ts";

const exec = promisify(execFile);

test("execution completion keeps its Taken terminal available until wrap-up, through reload", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  const answer = await launch(dashboard, {
    source: "open-dough",
    host: "cursor",
    workflow: "execution",
    identity: queuedIdentity,
    title: queuedTitle,
  });
  expect(launchResultSchema.parse(JSON.parse(answer.body)).kind).toBe(
    "launched",
  );
  const [record] = (await recordsOf(dashboard, "open-dough")) as LaunchRecord[];
  if (record?.session.host !== "cursor")
    throw new Error("Missing Cursor session.");
  const sessionId = record.session.sessionId;
  const command = record.request.reporting?.command;
  if (command === undefined)
    throw new Error("Missing Cursor reporting context");
  expect(record.doneAt).toBeUndefined();
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: (await origin.originGit("rev-parse", "main")).trim(),
    repository: "terryyin/open-dough",
  });
  await openUntilRead(page);
  const card = parts(page).taken.getByRole("article", {
    name: "Story A",
    exact: true,
  });
  // The selected Taken story's actions offer its current terminal; the
  // selection is page state, so each reload selects the story again.
  const entries = storyCardSessions(card);
  await expectCurrentTakenTerminalOffered(entries);
  const before = cursor.calls().length;
  const receipt = JSON.parse(
    (
      await exec("bash", ["-c", `${command} --outcome completed`], {
        cwd: origin.machine,
      })
    ).stdout,
  ) as Awaited<ReturnType<typeof submitCompletion>>;
  await reloadUntilRead(page);
  await expectCurrentTakenTerminalOffered(entries);
  const [reported] = (await recordsOf(
    dashboard,
    "open-dough",
  )) as LaunchRecord[];
  expect(reported?.completion?.receipt).toBe(receipt.receipt);
  expect(reported?.doneAt).toBeUndefined();
  await expect(sessionUnreadReportOf(card)).toHaveCount(0);
  expect(cursor.calls()).toHaveLength(before);
  // Explicit developer Done remains authoritative before wrap-up.
  await markDone(card);
  await expect(currentTakenTerminalControl(entries)).toHaveCount(0);
  await expect(openTerminalControl(card)).toHaveCount(0);
  expect(cursor.calls()).toHaveLength(before);
  const doneEntry = await shownDoneSessionEntriesOf(page, "Story A", sessionId);
  await expect(doneEntry).toContainText("Done");
});
