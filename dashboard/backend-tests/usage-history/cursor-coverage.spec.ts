// GraphBuild coverage: a worker that ran without usage is partial and out of
// the average; a launch with no usage.json, including an older retained
// launch, is unavailable rather than a zero point.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { retainedLaunchEnds } from "../../server/retainedUsageTasks.ts";
import { tokenIndexAnswer } from "../../server/tokenIndexRead.ts";
import { usageHistoryFile } from "../../server/usageHistory.ts";
import { importUsageHistory } from "../../server/usageImport.ts";
import { deriveUsageTaskSummary } from "../../server/usageTaskSummary.ts";
import { usageTariffs } from "../../server/usageTariffs.ts";
import { defaultCohort } from "../../src/usageTokenIndex.ts";
import { keepLaunchStore } from "../../test-support/support/launchStore.ts";
import {
  keepRetainedLaunch,
  nativeFile,
  writeCursorSession,
  writeCursorSessionUsage,
} from "../../test-support/usage-history/importHarness.ts";

const grokIndex = ({
  uncachedInput,
  cacheRead,
  cacheWrite = 0,
  output,
}: {
  readonly uncachedInput: number;
  readonly cacheRead: number;
  readonly cacheWrite?: number;
  readonly output: number;
}) => (uncachedInput * 2 + cacheWrite * 2 + cacheRead * 0.5 + output * 6) / 2;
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
const workerId = "b36ffce7-66d5-418f-8af5-ac7b46263b50";
const session = (at: number) =>
  `aaaaaaaa-bbbb-4ccc-8ddd-${String(at).padStart(12, "0")}`;
const ended = (at: number) =>
  `2026-11-${String(at).padStart(2, "0")}T12:00:00.000Z`;
const launch = (at: number) =>
  makeMe.aLaunchRecord
    .executing({
      identity: `SEED-360#graphbuild-${String(at)}`,
      title: `GraphBuild ${String(at)}`,
    })
    .inCursorSession({
      sessionId: session(at),
      continuation: { workspace: "/tmp" },
    })
    .launchedAt(ended(at))
    .completedWith({ message: "", receivedAt: ended(at) })
    .please();

async function importedHome() {
  const home = await mkdtemp(path.join(tmpdir(), "cursor-coverage-"));
  onTestFinished(() => rm(home, { recursive: true, force: true }));
  return {
    home,
    store: usageHistoryFile(home),
    transcripts: path.join(home, "cursor-transcripts"),
    sessions: path.join(home, "cursor-sessions"),
  };
}

function writeParentUsage(
  sessions: string,
  sessionId: string,
  extra?: { worker?: boolean },
) {
  const usage = makeMe.aCursorSessionUsage
    .forSession(sessionId)
    .withTurn({ turnId: `parent-${sessionId}`, ...parentTurn });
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

function writeWorkerEvidence(transcripts: string, sessionId: string) {
  writeCursorSession(
    transcripts,
    sessionId,
    makeMe.aCursorTranscript.withUserInput("parent").please(),
  );
  nativeFile(path.join(transcripts, sessionId, "subagents"), workerId, [
    {
      role: "assistant",
      message: { content: [{ type: "text", text: "work" }] },
    },
  ]);
}

async function graphBuildAnswer(home: string, store: string) {
  await importUsageHistory(
    makeMe.aUsageImportOptions
      .with({
        home,
        store,
        codexRoots: [],
        claudeRoots: [],
        cursorRoots: [path.join(home, "cursor-transcripts")],
        cursorSessionRoots: [path.join(home, "cursor-sessions")],
      })
      .please(),
  );
  return tokenIndexAnswer(
    {
      projects: [makeMe.aPublishedSource.openDough.please()],
      tariff: usageTariffs.cursor,
      checkedAt: null,
      summary: await deriveUsageTaskSummary(store),
      launches: await retainedLaunchEnds(home),
    },
    { ...defaultCohort, tool: "cursor" },
  );
}

test("a GraphBuild launch whose worker ran without usage is partial with that gap, shows parent usage, and stays out of the average", async () => {
  const { home, store, transcripts, sessions } = await importedHome();
  const measured = [...Array<number>(10).keys()].map((at) => at + 1);
  keepLaunchStore(home, {
    "open-dough": [...measured, 11].map((at) => launch(at)),
  });
  for (const at of measured) writeParentUsage(sessions, session(at));
  writeParentUsage(sessions, session(11));
  writeWorkerEvidence(transcripts, session(11));
  const answer = await graphBuildAnswer(home, store);
  const partial = answer.tasks.find(
    ({ identity }) => identity === "SEED-360#graphbuild-11",
  );
  expect(partial).toMatchObject({
    index: parentIndex,
    coverage: { kind: "partial", gaps: ["missing-worker-evidence"] },
  });
  expect(
    answer.tasks
      .filter(({ coverage }) => coverage.kind === "measured")
      .map(({ identity }) => identity),
  ).toEqual(measured.map((at) => `SEED-360#graphbuild-${String(at)}`));
  expect(answer.unavailable).toBe(0);
  expect(answer.average).toEqual([
    {
      at: ended(10),
      task: answer.tasks.find(
        ({ identity }) => identity === "SEED-360#graphbuild-10",
      )?.id,
      value: parentIndex,
    },
  ]);
});

test("a GraphBuild launch with no usage.json is unavailable rather than a zero point", async () => {
  const { home, store, sessions } = await importedHome();
  keepLaunchStore(home, {
    "open-dough": [launch(1), launch(2)],
  });
  writeParentUsage(sessions, session(1), { worker: true });
  const answer = await graphBuildAnswer(home, store);
  expect(answer.tasks.map(({ identity, index }) => [identity, index])).toEqual([
    [
      "SEED-360#graphbuild-1",
      parentIndex +
        grokIndex({
          uncachedInput: 30,
          cacheRead: 20,
          output: 5,
        }),
    ],
  ]);
  expect(answer.tasks.some(({ index }) => index === 0)).toBe(false);
  expect(answer.unavailable).toBe(1);
  expect(answer.average).toEqual([]);
});

test("an older retained GraphBuild launch without usage is unavailable rather than zero", async () => {
  const { home, store } = await importedHome();
  keepRetainedLaunch(home, launch(3));
  const answer = await graphBuildAnswer(home, store);
  expect(answer.tasks).toEqual([]);
  expect(answer.unavailable).toBe(1);
  expect(answer.unpriced).toBe(0);
  expect(answer.average).toEqual([]);
});
