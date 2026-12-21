// Continuing a scoped Cursor session (plan 329 slice 3): terminal
// attach/open, recovery resume, and cannot-load replacement each spawn
// with the recorded scope in CURSOR_CONFIG_DIR and no `--model` flag,
// a missing or unreadable recorded scope refuses with an explanation
// and spawns nothing. A Default record's recovery carries no scope; that
// case lives in ./cursor-session-recovery.spec.ts. Held preconditions use
// the public launch boundary (heldCursorExecutions); Recover and Open
// terminal keep the discriminating UI observations.
import { mkdirSync, rmSync } from "node:fs";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
import path from "node:path";
import { storyA } from "../../Distribution/tests/support/queued-repository.mjs";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  expectContinuationThroughScope,
  recordedScope,
} from "../../dashboard/test-support/support/cursorScopeAssertions.ts";
import {
  expectNormalizedReading,
  expectReadingWithoutScreenLabel,
} from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  agentNotRunningLabel,
  endHeldClient,
  keptRecords,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { openHeldCursorExecutions } from "../../dashboard/test-support/support/heldCursorExecutions.ts";
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";

test.use({ cursorSubmitPaintMs: 300 });

const scopeRefusal =
  "The GraphBuild configuration saved for this session is missing or cannot be read";

test("recovery and terminal open resume a scoped session through its recorded scope, preserving a deliberate default change", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await openHeldCursorExecutions(page, dashboard, origin, cursor, [
    { story: storyA, model: "gpt-5.2" },
  ]);
  const [record] = keptRecords(dashboard.home);
  if (record?.session.host !== "cursor" || record.session.location === "cloud")
    throw new Error("Missing Cursor.");
  const sessionId = record.session.sessionId;
  const scope = recordedScope(record);
  const workspace = record.session.continuation.workspace;
  await endHeldClient(page, cursor, dashboard.home);
  // The developer deliberately changes their Cursor default to another
  // model before resuming; the resume must neither use nor overwrite it.
  cursor.changeSharedModel("composer-2.5");
  const sharedAfterChange = cursor.sharedConfig();
  await reloadUntilRead(page);
  const entry = sessionEntriesIn(parts(page).taken);
  await expectReadingWithoutScreenLabel(entry, agentNotRunningLabel);
  const attachesBefore = cursor.attaches().length;
  await entry.getByRole("button", { name: "Recover" }).click();
  await expectNormalizedReading(entry, "Ready for review", true);
  await expect.poll(() => cursor.attaches().length).toBe(attachesBefore + 1);
  const resumed = cursor.attaches().at(-1);
  expectContinuationThroughScope(resumed, scope);
  expect(resumed?.args).toEqual(["--cwd", workspace, "--resume", sessionId]);
  expect(cursor.sharedConfig()).toBe(sharedAfterChange);
  expect(JSON.parse(cursor.configIn(scope)) as unknown).toMatchObject({
    model: "gpt-5.2",
  });

  // Terminal attach/open after the client is no longer held spawns a
  // fresh client through the same scope.
  await endHeldClient(page, cursor, dashboard.home);
  await page.reload();
  const attachesBeforeOpen = cursor.attaches().length;
  await openCurrentTakenTerminal(entry);
  const panel = terminalPanel(page);
  await expect(terminalScreenParts(panel).rows).toContainText(
    "Add a follow-up",
  );
  await expect
    .poll(() => cursor.attaches().length)
    .toBe(attachesBeforeOpen + 1);
  const attached = cursor.attaches().at(-1);
  expectContinuationThroughScope(attached, scope);
  expect(attached?.args).toEqual(["--cwd", workspace, "--resume", sessionId]);
  expect(attached?.pid).not.toBe(resumed?.pid);
  expect(cursor.sharedConfig()).toBe(sharedAfterChange);
});

test("cannot-load replacement for a scoped session keeps the scope and sends no model flag", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await openHeldCursorExecutions(page, dashboard, origin, cursor, [
    { story: storyA, model: "gpt-5.2" },
  ]);
  const [before] = keptRecords(dashboard.home);
  if (before?.session.host !== "cursor" || before.session.location === "cloud")
    throw new Error("Missing Cursor.");
  const scope = recordedScope(before);
  const workspace = before.session.continuation.workspace;
  const sharedBefore = cursor.sharedConfig();
  // Public held lifetime already settled first input and last-held; end
  // only that confirmed client so recovery starts from a stopped session.
  await endHeldClient(page, cursor, dashboard.home);
  cursor.setAttachMode("cannot-load");
  await reloadUntilRead(page);
  const entry = sessionEntriesIn(parts(page).taken);
  await expectReadingWithoutScreenLabel(entry, agentNotRunningLabel);
  await entry.getByRole("button", { name: "Recover" }).click();
  await expectNormalizedReading(entry, "Awaiting first instruction", false);
  const [after] = keptRecords(dashboard.home);
  if (after?.session.host !== "cursor" || after.session.location === "cloud")
    throw new Error("Missing Cursor.");
  const replacementId = after.session.sessionId;
  expect(replacementId).not.toBe(before.session.sessionId);
  // The replacement record remembers the same scope for later resumes.
  expect(recordedScope(after)).toBe(scope);
  expect(after.session.continuation.args).toEqual([
    expect.any(String),
    "--cwd",
    workspace,
    "--resume",
    replacementId,
  ]);
  // The cannot-load resume attempt and the replacement client both ran
  // through the scope; the replacement needed no `--model` flag.
  const attempt = cursor.attaches().at(-2);
  expectContinuationThroughScope(attempt, scope);
  expect(attempt?.sessionId).toBe(before.session.sessionId);
  const replacement = cursor.attaches().at(-1);
  expectContinuationThroughScope(replacement, scope);
  expect(replacement?.sessionId).toBe(replacementId);
  const prompt = replacement?.args.at(-1) ?? "";
  expect(replacement?.args).toEqual([
    "--session-id",
    replacementId,
    "--cwd",
    workspace,
    ...cursorInitialPromptArgs(prompt),
  ]);
  expect(cursor.sharedConfig()).toBe(sharedBefore);
  expect(JSON.parse(cursor.configIn(scope)) as unknown).toMatchObject({
    model: "gpt-5.2",
  });
});

test("a missing or unreadable recorded scope refuses recovery and terminal open, spawning nothing", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  await openHeldCursorExecutions(page, dashboard, origin, cursor, [
    { story: storyA, model: "gpt-5.2" },
  ]);
  const [record] = keptRecords(dashboard.home);
  if (record === undefined) throw new Error("Missing record.");
  const scope = recordedScope(record);
  const sharedBefore = cursor.sharedConfig();
  await endHeldClient(page, cursor, dashboard.home);
  await reloadUntilRead(page);
  const entry = sessionEntriesIn(parts(page).taken);
  await expectReadingWithoutScreenLabel(entry, agentNotRunningLabel);

  // Unreadable: the scope's configuration is no longer a readable file.
  rmSync(path.join(scope, "cli-config.json"), { force: true });
  mkdirSync(path.join(scope, "cli-config.json"));
  const attachesBefore = cursor.attaches().length;
  const callsBefore = cursor.calls().length;
  await entry.getByRole("button", { name: "Recover" }).click();
  await expect(entry).toContainText(scopeRefusal);
  await expect(entry).toContainText(
    "not continued with your shared GraphBuild configuration",
  );
  expect(cursor.attaches()).toHaveLength(attachesBefore);
  expect(cursor.calls()).toHaveLength(callsBefore);
  expect(cursor.sharedConfig()).toBe(sharedBefore);

  // Missing: the whole scope is gone, so terminal open also refuses and
  // still spawns nothing against the shared configuration.
  rmSync(scope, { recursive: true, force: true });
  await openCurrentTakenTerminal(entry);
  const panel = terminalPanel(page);
  await expect(panel).toContainText(scopeRefusal);
  await expect(panel).toContainText(
    "not continued with your shared GraphBuild configuration",
  );
  await expect(panel).toContainText("Nothing was started.");
  await expect(panel).not.toContainText("The session could not be attached");
  expect(cursor.attaches()).toHaveLength(attachesBefore);
  expect(cursor.calls()).toHaveLength(callsBefore);
  expect(cursor.sharedConfig()).toBe(sharedBefore);
});
