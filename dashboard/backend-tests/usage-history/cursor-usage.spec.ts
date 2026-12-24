// GraphBuild session usage.json turns enter the usage store once, workers
// included; CLI-shaped turns without turnId are not the source.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  readUsageHistory,
  taskUsage,
  usageHistoryFile,
} from "../../server/usageHistory.ts";
import { importUsageHistory } from "../../server/usageImport.ts";
import type { UsageResponses } from "../../server/usageResponsesFile.ts";
import { test } from "../../test-support/usage-history/retainedUsageTest.ts";
import {
  keepRetainedLaunch,
  writeCursorSessionUsage,
} from "../../test-support/usage-history/importHarness.ts";

const sessionId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const parentTurn = "3843d8e1-471d-4661-8be7-6cbe8952f25c";
const workerTurn = "usage:b36ffce7-66d5-418f-8af5-ac7b46263b50:1279:0:1";

function keepGraphBuildLaunch(home: string) {
  keepRetainedLaunch(
    home,
    makeMe.aLaunchRecord
      .executing({
        identity: "SEED-360#view-cursor-task-token-usage",
        title: "View token usage for dashboard-launched Cursor tasks",
      })
      .inCursorSession({
        sessionId,
        continuation: { workspace: home },
      })
      .please(),
  );
}

function importOptions(home: string, root: string, sessions: string) {
  return makeMe.aUsageImportOptions
    .with({
      home,
      store: usageHistoryFile(home),
      codexRoots: [root],
      claudeRoots: [],
      cursorRoots: [],
      cursorSessionRoots: [sessions],
    })
    .please();
}

test("stores GraphBuild parent and worker turns once with inclusive input, model and effort", async ({
  home,
  root,
}) => {
  keepGraphBuildLaunch(home);
  const sessions = path.join(home, "cursor-sessions");
  writeCursorSessionUsage(
    sessions,
    makeMe.aCursorSessionUsage
      .forSession(sessionId)
      .withEffort("xhigh")
      .withTurn({
        turnId: parentTurn,
        inputTokens: 100,
        cachedReadTokens: 60,
        cacheCreationTokens: 10,
        outputTokens: 7,
        reasoningTokens: 3,
        model: "grok-4.7",
      })
      .withWorkerTurn({
        turnId: workerTurn,
        inputTokens: 50,
        cachedReadTokens: 20,
        outputTokens: 5,
        reasoningTokens: 2,
        model: "grok-4.7-worker",
      })
      .please(),
  );
  const options = importOptions(home, root, sessions);
  await importUsageHistory(options);
  const history = await readUsageHistory(options.store);
  const task = Object.values(history.tasks).find(
    (item) => item.sessionId === sessionId,
  );
  assert(task, "retained GraphBuild launch should store a usage task");
  expect(taskUsage(history, task.id)).toMatchObject({
    requests: 2,
    tokens: { uncachedInput: 60, cacheRead: 80, cacheWrite: 10, output: 12 },
  });
  const responses = JSON.parse(
    readFileSync(options.responses, "utf8"),
  ) as UsageResponses;
  const observed = Object.values(responses.observations);
  const parent = observed.find((item) => item.turnId === parentTurn);
  const worker = observed.find((item) => item.turnId === workerTurn);
  assert(parent && worker);
  expect(parent).toMatchObject({
    host: "cursor",
    sessionId,
    settings: { model: "grok-4.7", effort: "xhigh" },
    tokens: { uncachedInput: 30, cacheRead: 60, cacheWrite: 10, output: 7 },
  });
  expect(parent.measurements[0]?.definition).toBe("cursor-inclusive-input");
  expect(worker).toMatchObject({
    host: "cursor",
    sessionId,
    settings: { model: "grok-4.7-worker", effort: "xhigh" },
    tokens: { uncachedInput: 30, cacheRead: 20, cacheWrite: 0, output: 5 },
  });
});

test("a second GraphBuild import counts each turnId once", async ({
  home,
  root,
}) => {
  keepGraphBuildLaunch(home);
  const sessions = path.join(home, "cursor-sessions");
  writeCursorSessionUsage(
    sessions,
    makeMe.aCursorSessionUsage
      .forSession(sessionId)
      .withTurn({
        turnId: parentTurn,
        inputTokens: 100,
        cachedReadTokens: 60,
        cacheCreationTokens: 10,
        outputTokens: 7,
      })
      .withWorkerTurn({
        turnId: workerTurn,
        inputTokens: 50,
        cachedReadTokens: 20,
        outputTokens: 5,
      })
      .please(),
  );
  const options = importOptions(home, root, sessions);
  await importUsageHistory(options);
  const before = JSON.stringify(await readUsageHistory(options.store));
  await importUsageHistory(options);
  expect(JSON.stringify(await readUsageHistory(options.store))).toBe(before);
  const history = await readUsageHistory(options.store);
  const task = Object.values(history.tasks).find(
    (item) => item.sessionId === sessionId,
  );
  assert(task);
  expect(taskUsage(history, task.id).requests).toBe(2);
});

test("a missing GraphBuild usage.json leaves the task without counters", async ({
  home,
  root,
}) => {
  keepGraphBuildLaunch(home);
  const sessions = path.join(home, "cursor-sessions");
  const options = importOptions(home, root, sessions);
  await importUsageHistory(options);
  const history = await readUsageHistory(options.store);
  const task = Object.values(history.tasks).find(
    (item) => item.sessionId === sessionId,
  );
  assert(task, "retained GraphBuild launch should store a usage task");
  expect(taskUsage(history, task.id)).toMatchObject({
    requests: 0,
    tokens: {
      uncachedInput: null,
      cacheRead: null,
      cacheWrite: null,
      output: null,
    },
  });
});

test("CLI-shaped GraphBuild turns without turnId are not the source", async ({
  home,
  root,
}) => {
  keepGraphBuildLaunch(home);
  const sessions = path.join(home, "cursor-sessions");
  writeCursorSessionUsage(
    sessions,
    makeMe.aCursorSessionUsage
      .forSession(sessionId)
      .withTurn({
        turnId: parentTurn,
        inputTokens: 100,
        cachedReadTokens: 60,
        cacheCreationTokens: 10,
        outputTokens: 7,
      })
      .withCliTurn({
        inputTokens: 9000,
        cachedReadTokens: 0,
        outputTokens: 800,
      })
      .please(),
  );
  const options = importOptions(home, root, sessions);
  await importUsageHistory(options);
  const history = await readUsageHistory(options.store);
  const task = Object.values(history.tasks).find(
    (item) => item.sessionId === sessionId,
  );
  assert(task);
  expect(taskUsage(history, task.id)).toMatchObject({
    requests: 1,
    tokens: { uncachedInput: 30, cacheRead: 60, cacheWrite: 10, output: 7 },
  });
});
