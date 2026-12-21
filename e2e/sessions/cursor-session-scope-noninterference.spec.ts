// Non-interference across scoped Cursor sessions and scope lifetime:
// overlapping chosen-model launches keep separate scopes and models with
// the shared configuration untouched; and a subsequent Default launch follows
// a deliberate new shared default without creating a scope while a stopped
// scoped session keeps its recorded scope (Recover through that default
// change stays in cursor-session-scope-continuation.spec.ts). Deleting a
// scoped session's launch record retires exactly its scope in
// ../../dashboard/backend-tests/sessions/launch-history-removed.spec.ts.
import { existsSync, readdirSync } from "node:fs";
import { cursorInitialPromptArgs } from "../../dashboard/server/hosts/cursor/command.ts";
import path from "node:path";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { recordedScope } from "../../dashboard/test-support/support/cursorScopeAssertions.ts";
import { expectReadingWithoutScreenLabel } from "../../dashboard/test-support/support/cursorSessionReading.ts";
import {
  agentNotRunningLabel,
  endHeldClient,
  keptRecords,
  launchSecondHeldSession,
  startScopedCursorExecution,
} from "../../dashboard/test-support/support/cursorSessionRecovery.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { cursorModels } from "../../dashboard/test-support/support/fakeCursor.ts";

test.use({ cursorSubmitPaintMs: 300 });

function scopesHome(home: string): string {
  return path.join(home, ".open-dough", "dashboard", "cursor-session-scopes");
}

test("two overlapping chosen-model launches keep separate scopes and models, with the shared configuration untouched", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  cursor.listModels([
    ...cursorModels,
    { model: "composer-2.5", name: "Composer 2.5" },
  ]);
  const sharedBefore = cursor.sharedConfig();
  await startScopedCursorExecution(
    page,
    origin,
    cursor,
    dashboard.home,
    "gpt-5.2",
  );
  const [started] = keptRecords(dashboard.home);
  if (
    started?.session.host !== "cursor" ||
    started.session.location === "cloud"
  ) {
    throw new Error("Missing a kept Cursor session.");
  }
  const firstSessionId = started.session.sessionId;
  const secondSessionId = await launchSecondHeldSession(
    page,
    origin,
    cursor,
    dashboard.home,
    "composer-2.5",
  );
  expect(secondSessionId).not.toBe(firstSessionId);

  const records = keptRecords(dashboard.home);
  expect(records).toHaveLength(2);
  const first = records.find(
    (record) => record.session.sessionId === firstSessionId,
  );
  const second = records.find(
    (record) => record.session.sessionId === secondSessionId,
  );
  if (first === undefined || second === undefined) {
    throw new Error("Missing a kept Cursor session.");
  }
  const firstScope = recordedScope(first);
  const secondScope = recordedScope(second);
  expect(secondScope).not.toBe(firstScope);
  for (const scope of [firstScope, secondScope]) {
    expect(scope.startsWith(`${scopesHome(dashboard.home)}${path.sep}`)).toBe(
      true,
    );
    // Both scopes are retained while both records keep their sessions
    // resumable.
    expect(existsSync(scope)).toBe(true);
  }
  expect(JSON.parse(cursor.configIn(firstScope)) as unknown).toMatchObject({
    model: "gpt-5.2",
  });
  expect(JSON.parse(cursor.configIn(secondScope)) as unknown).toMatchObject({
    model: "composer-2.5",
  });
  const firstClient = cursor
    .attaches()
    .find((each) => each.sessionId === firstSessionId);
  const secondClient = cursor
    .attaches()
    .find((each) => each.sessionId === secondSessionId);
  expect(firstClient?.env["CURSOR_CONFIG_DIR"]).toBe(firstScope);
  expect(firstClient?.args).toContain("gpt-5.2");
  expect(secondClient?.env["CURSOR_CONFIG_DIR"]).toBe(secondScope);
  expect(secondClient?.args).toContain("composer-2.5");
  // Neither launch wrote outside its own scope.
  expect(cursor.sharedConfig()).toBe(sharedBefore);
});

test("a subsequent Default launch follows a deliberate new shared default while a stopped scoped session keeps its scope", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  // Scoped Recover through a deliberate default change is proved in
  // cursor-session-scope-continuation.spec.ts; this case asserts only that
  // a later Default launch follows the new shared default without creating
  // a scope, leaving the first session's recorded scope alone.
  await startScopedCursorExecution(
    page,
    origin,
    cursor,
    dashboard.home,
    "gpt-5.2",
  );
  const [record] = keptRecords(dashboard.home);
  if (record === undefined) throw new Error("Missing record.");
  const scope = recordedScope(record);
  await endHeldClient(page, cursor, dashboard.home);
  cursor.changeSharedModel("composer-2.5");
  const sharedAfterChange = cursor.sharedConfig();
  await reloadUntilRead(page);
  await expectReadingWithoutScreenLabel(
    sessionEntriesIn(parts(page).taken),
    agentNotRunningLabel,
  );
  expect(JSON.parse(cursor.configIn(scope)) as unknown).toMatchObject({
    model: "gpt-5.2",
  });

  // A subsequent Default launch creates no scope and runs against the
  // shared configuration, whose model is now the deliberate new default.
  const [scoped] = keptRecords(dashboard.home);
  if (
    scoped?.session.host !== "cursor" ||
    scoped.session.location === "cloud"
  ) {
    throw new Error("Missing a kept Cursor session.");
  }
  const secondSessionId = await launchSecondHeldSession(
    page,
    origin,
    cursor,
    dashboard.home,
  );
  expect(secondSessionId).not.toBe(scoped.session.sessionId);
  const records = keptRecords(dashboard.home);
  expect(records).toHaveLength(2);
  const defaulted = records.find(
    (each) => each.session.sessionId === secondSessionId,
  );
  if (
    defaulted?.session.host !== "cursor" ||
    defaulted.session.location === "cloud"
  ) {
    throw new Error("Missing the Default Cursor session.");
  }
  expect(defaulted.session.continuation.configScope).toBeUndefined();
  const defaultClient = cursor
    .attaches()
    .find((each) => each.sessionId === secondSessionId);
  expect(defaultClient?.env["CURSOR_CONFIG_DIR"]).toBe(cursor.sharedConfigDir);
  expect(defaultClient?.args).not.toContain("--model");
  const prompt = defaultClient?.args.at(-1) ?? "";
  expect(defaultClient?.args).toEqual([
    "--session-id",
    secondSessionId,
    "--cwd",
    path.join(origin.project, ".worktrees", "story-b"),
    ...cursorInitialPromptArgs(prompt),
  ]);
  // Exactly the first session's scope exists; the Default launch made none.
  expect(readdirSync(scopesHome(dashboard.home))).toEqual([
    path.basename(scope),
  ]);
  expect(cursor.sharedConfig()).toBe(sharedAfterChange);
  expect(JSON.parse(cursor.sharedConfig()) as unknown).toMatchObject({
    model: "composer-2.5",
  });
});
