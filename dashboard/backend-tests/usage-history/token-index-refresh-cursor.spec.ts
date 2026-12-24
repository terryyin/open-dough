// Refresh brings GraphBuild session usage written since the last check,
// parent and worker turns once, and leaves unrelated sessions unread.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { retainedLaunchEnds } from "../../server/retainedUsageTasks.ts";
import { tokenIndexAnswer } from "../../server/tokenIndexRead.ts";
import { lastUsageCheck, recordUsageCheck } from "../../server/usageCheck.ts";
import {
  readUsageHistory,
  usageHistoryFile,
} from "../../server/usageHistory.ts";
import {
  importUsageHistory,
  usageHistorySince,
} from "../../server/usageImport.ts";
import { refreshUsageHistory } from "../../server/usageRefresh.ts";
import { deriveUsageTaskSummary } from "../../server/usageTaskSummary.ts";
import { usageTariffs } from "../../server/usageTariffs.ts";
import { defaultCohort } from "../../src/usageTokenIndex.ts";
import { keepLaunchRecords } from "../../test-support/support/launchStore.ts";
import { grokIndex } from "../../test-support/usage-history/graphBuildIndex.ts";
import {
  writeCursorSession,
  writeCursorSessionUsage,
} from "../../test-support/usage-history/importHarness.ts";

const project = makeMe.aPublishedSource.openDough.please();
const cohort = { ...defaultCohort, tool: "cursor" as const };
const parentTurn = {
  inputTokens: 100,
  cachedReadTokens: 60,
  cacheCreationTokens: 10,
  outputTokens: 7,
  model: "grok-4.7",
};
const parentIndex = grokIndex({
  uncachedInput: 30,
  cacheRead: 60,
  cacheWrite: 10,
  output: 7,
});
const workerIndex = grokIndex({
  uncachedInput: 30,
  cacheRead: 20,
  output: 5,
});
const workerId = "b36ffce7-66d5-418f-8af5-ac7b46263b50";
const session = (at: number) =>
  `aaaaaaaa-bbbb-4ccc-8ddd-${String(at).padStart(12, "0")}`;
const day = (date: number) =>
  `2026-11-${String(date).padStart(2, "0")}T12:00:00.000Z`;
const checkAt = new Date(day(4));
const repeatAt = new Date(day(5));
const identity = (at: number) => `SEED-360#graphbuild-${String(at)}`;

const finished = (at: number, home: string) =>
  makeMe.aLaunchRecord
    .executing({ identity: identity(at), title: `GraphBuild ${String(at)}` })
    .inCursorSession({
      sessionId: session(at),
      continuation: { workspace: home },
    })
    .launchedAt(day(at))
    .completedWith({ message: "", receivedAt: day(at) })
    .please();

function writeLaunchUsage(
  sessions: string,
  at: number,
  extra?: { worker?: boolean },
) {
  const usage = makeMe.aCursorSessionUsage
    .forSession(session(at))
    .withTurn({ turnId: `parent-${session(at)}`, ...parentTurn });
  if (extra?.worker === true)
    usage.withWorkerTurn({
      turnId: `usage:${workerId}:1:0:1`,
      inputTokens: 50,
      cachedReadTokens: 20,
      outputTokens: 5,
      model: "grok-4.7",
    });
  writeCursorSessionUsage(sessions, usage.please());
}

async function firstImport() {
  const home = await mkdtemp(
    path.join(tmpdir(), "token-index-cursor-refresh-"),
  );
  onTestFinished(() => rm(home, { recursive: true, force: true }));
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const transcripts = path.join(home, "cursor-transcripts");
  const sessions = path.join(home, "cursor-sessions");
  const store = usageHistoryFile(home);
  const sources = {
    home,
    store,
    codexRoots: [],
    claudeRoots: [],
    cursorRoots: [transcripts],
    cursorSessionRoots: [sessions],
  };
  keepLaunchRecords(home, [finished(1, home)]);
  writeCursorSession(
    transcripts,
    session(1),
    makeMe.aCursorTranscript.withUserInput("parent").please(),
  );
  writeLaunchUsage(sessions, 1);
  await importUsageHistory({ ...sources, since: usageHistorySince });
  await recordUsageCheck(store, "2026-11-02T09:00:00.000Z");
  return { sources, transcripts, sessions };
}

async function chartContext({ home, store }: { home: string; store: string }) {
  return {
    projects: [project],
    launches: await retainedLaunchEnds(home),
    tariff: usageTariffs.cursor,
    checkedAt: await lastUsageCheck(store),
  };
}

async function graphBuildChart(sources: { home: string; store: string }) {
  const summary = await deriveUsageTaskSummary(sources.store);
  return {
    summary,
    chart: tokenIndexAnswer(
      { ...(await chartContext(sources)), summary },
      cohort,
    ),
  };
}

function finishNewLaunch(home: string, transcripts: string, sessions: string) {
  keepLaunchRecords(home, [finished(1, home), finished(3, home)]);
  writeCursorSession(
    transcripts,
    session(3),
    makeMe.aCursorTranscript.withUserInput("parent").please(),
  );
  writeLaunchUsage(sessions, 3, { worker: true });
}

test("Refresh brings a new GraphBuild launch's parent and worker usage once", async () => {
  const { sources, transcripts, sessions } = await firstImport();
  finishNewLaunch(sources.home, transcripts, sessions);
  vi.setSystemTime(checkAt);

  expect(await refreshUsageHistory(sources)).toEqual({
    checkedAt: checkAt.toISOString(),
  });
  const { summary, chart } = await graphBuildChart(sources);

  expect(chart.checkedAt).toBe(checkAt.toISOString());
  expect(
    chart.tasks.map(({ identity, coverage, index }) => [
      identity,
      coverage.kind,
      index,
    ]),
  ).toEqual([
    [identity(1), "measured", parentIndex],
    [identity(3), "measured", parentIndex + workerIndex],
  ]);
  expect(
    summary.tasks.find((task) => task.identity === identity(3))?.usage,
  ).toMatchObject([{ responses: 2, tokens: { output: 12 } }]);
});

test("a repeated unchanged GraphBuild Refresh leaves the store bytes unchanged", async () => {
  const { sources, transcripts, sessions } = await firstImport();
  const { store } = sources;
  finishNewLaunch(sources.home, transcripts, sessions);
  vi.setSystemTime(checkAt);
  await refreshUsageHistory(sources);
  const { chart } = await graphBuildChart(sources);
  const history = await readFile(store);

  vi.setSystemTime(repeatAt);
  expect(await refreshUsageHistory(sources)).toEqual({
    checkedAt: repeatAt.toISOString(),
  });
  const repeated = await graphBuildChart(sources);
  expect(repeated.chart).toEqual({
    ...chart,
    checkedAt: repeatAt.toISOString(),
  });
  expect(await readFile(store)).toEqual(history);
});

test("Refresh ignores an unrelated GraphBuild session", async () => {
  const { sources, transcripts, sessions } = await firstImport();
  const { store } = sources;
  finishNewLaunch(sources.home, transcripts, sessions);
  writeCursorSession(
    transcripts,
    "unrelated-session",
    makeMe.aCursorTranscript.withUserInput("other work").please(),
  );
  writeCursorSessionUsage(
    sessions,
    makeMe.aCursorSessionUsage
      .forSession("unrelated-session")
      .withTurn({
        turnId: "unrelated-turn",
        inputTokens: 9_000,
        cachedReadTokens: 0,
        outputTokens: 800,
        model: "grok-4.7",
      })
      .please(),
  );
  vi.setSystemTime(checkAt);

  await refreshUsageHistory(sources);
  const { chart } = await graphBuildChart(sources);
  expect(chart.tasks.map(({ identity }) => identity)).toEqual([
    identity(1),
    identity(3),
  ]);
  const stored = await readUsageHistory(store);
  expect(Object.keys(stored.sessions)).toEqual([
    `cursor:${session(1)}`,
    `cursor:${session(3)}`,
  ]);
  expect(stored.gaps.map(({ sessionId }) => sessionId)).not.toContain(
    "unrelated-session",
  );
});
