// GraphBuild launches and recovered dashboard transcripts enter usage records.
import assert from "node:assert/strict";
import path from "node:path";
import { expect } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  readUsageHistory,
  usageHistoryFile,
} from "../../server/usageHistory.ts";
import { importUsageHistory } from "../../server/usageImport.ts";
import { test } from "../../test-support/usage-history/retainedUsageTest.ts";
import {
  keepRetainedLaunch,
  writeCursorSession,
} from "../../test-support/usage-history/importHarness.ts";
import { configuredRepository } from "../../test-support/usage-history/recoveryHarness.ts";

const retainedSession = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const recoveredSession = "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff";
const recoveredReference = "ca7430bd-0d52-499d-a1bd-660263c77c12";

test("stores a retained GraphBuild launch as a cursor task", async ({
  home,
  root,
}) => {
  const options = makeMe.aUsageImportOptions
    .with({
      home,
      store: usageHistoryFile(home),
      codexRoots: [root],
      claudeRoots: [],
      cursorRoots: [],
    })
    .please();
  keepRetainedLaunch(
    home,
    makeMe.aLaunchRecord
      .executing({
        identity: "SEED-360#view-cursor-task-token-usage",
        title: "View token usage for dashboard-launched Cursor tasks",
      })
      .inCursorSession({
        sessionId: retainedSession,
        continuation: { workspace: home },
      })
      .please(),
  );
  await importUsageHistory(options);
  const stored = await readUsageHistory(options.store);
  const task = Object.values(stored.tasks).find(
    (item) => item.sessionId === retainedSession,
  );
  assert(task, "retained GraphBuild launch should store a usage task");
  expect(task).toEqual(
    expect.objectContaining({
      host: "cursor",
      kind: "launch",
      origin: "dashboard",
      sessionId: retainedSession,
    }),
  );
});

test("recovers a dashboard GraphBuild task from a transcript with host cursor reporting", async ({
  home,
  root,
}) => {
  const repo = await configuredRepository(
    home,
    makeMe.aRepository.withRevision("then", {}).please(),
  );
  const transcripts = path.join(home, "cursor-transcripts");
  const options = makeMe.aUsageImportOptions
    .with({
      home,
      store: usageHistoryFile(home),
      codexRoots: [root],
      claudeRoots: [],
      cursorRoots: [transcripts],
    })
    .please();
  writeCursorSession(
    transcripts,
    recoveredSession,
    makeMe.aCursorTranscript
      .withUserInput(
        [
          "<timestamp>Saturday, Nov 14, 2026, 10:00 AM (UTC+8)</timestamp>",
          "<user_query>",
          "Established session:",
          `- workspace: ${repo.integration}`,
          "",
          "$dough-execute-plan SEED-360#view-cursor-task-token-usage",
          "Dashboard reporting context:",
          "- project: historic",
          "- host: cursor",
          `- launch reference: ${recoveredReference}`,
          "</user_query>",
        ].join("\n"),
      )
      .please(),
  );
  await importUsageHistory(options);
  const stored = await readUsageHistory(options.store);
  const task = Object.values(stored.tasks).find(
    (item) => item.sessionId === recoveredSession,
  );
  assert(task, "GraphBuild transcript should recover a dashboard task");
  expect(task).toEqual(
    expect.objectContaining({
      host: "cursor",
      kind: "recovered",
      origin: "dashboard",
      sessionId: recoveredSession,
      launchReference: recoveredReference,
      project: "historic",
    }),
  );
});
