// Refresh brings a finished GraphBuild launch's session usage onto the Usage
// chart. Checking stays “Checking for new usage…”.
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { usageHistoryFile } from "../../dashboard/server/usageHistory.ts";
import { importUsageHistory } from "../../dashboard/server/usageImport.ts";
import { keepLaunchStore } from "../../dashboard/test-support/support/launchStore.ts";
import { test } from "../../dashboard/test-support/support/pageTest.ts";
import { systemSettingsMachine } from "../../dashboard/test-support/support/systemSettingsMachine.ts";
import { visitUsage } from "../../dashboard/test-support/support/systemSettingsUsagePage.ts";
import { grokIndex } from "../../dashboard/test-support/usage-history/graphBuildIndex.ts";
import {
  writeCursorSession,
  writeCursorSessionUsage,
} from "../../dashboard/test-support/usage-history/importHarness.ts";

const day = (date: number) =>
  `2026-11-${String(date).padStart(2, "0")}T12:00:00.000Z`;
const parentTokens = {
  uncachedInput: 1_000,
  cacheRead: 9_000,
  cacheWrite: 0,
  output: 100,
};
const workerTokens = {
  uncachedInput: 1_000,
  cacheRead: 1_000,
  cacheWrite: 0,
  output: 50,
};
const graphBuildIndex = grokIndex(parentTokens) + grokIndex(workerTokens);
const firstPoint = `Nov 6 · GraphBuild · ${graphBuildIndex.toLocaleString("en-US")}`;
const nextPoint = `Nov 8 · GraphBuild · ${graphBuildIndex.toLocaleString("en-US")}`;
const firstSession = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const nextSession = "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff";
const parentTurn = "3843d8e1-471d-4661-8be7-6cbe8952f25c";
const workerTurn = "usage:b36ffce7-66d5-418f-8af5-ac7b46263b50:1279:0:1";
const nextParentTurn = "4843d8e1-471d-4661-8be7-6cbe8952f25c";
const nextWorkerTurn = "usage:c36ffce7-66d5-418f-8af5-ac7b46263b50:1279:0:1";

let fixture: ReturnType<typeof systemSettingsMachine>;
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-15T12:00:00.000Z") });
  fixture = systemSettingsMachine();
});
test.afterEach(async () => fixture.close());

const graphBuildLaunch = (
  identity: string,
  sessionId: string,
  ended: number,
  home: string,
) =>
  makeMe.aLaunchRecord
    .executing({ identity, title: identity })
    .inCursorSession({
      sessionId,
      continuation: { workspace: home },
    })
    .launchedAt(day(ended))
    .completedWith({ message: "", receivedAt: day(ended) })
    .please();

const writeGraphBuildSession = (
  transcripts: string,
  sessions: string,
  sessionId: string,
  parent: string,
  worker: string,
) => {
  writeCursorSession(
    transcripts,
    sessionId,
    makeMe.aCursorTranscript.withUserInput("parent").please(),
  );
  writeCursorSessionUsage(
    sessions,
    makeMe.aCursorSessionUsage
      .forSession(sessionId)
      .withEffort("high")
      .withTurn({
        turnId: parent,
        inputTokens: 10_000,
        cachedReadTokens: 9_000,
        outputTokens: 100,
        model: "grok-4.7",
      })
      .withWorkerTurn({
        turnId: worker,
        inputTokens: 2_000,
        cachedReadTokens: 1_000,
        outputTokens: 50,
        model: "grok-4.7",
      })
      .please(),
  );
};

test("Refresh brings a finished GraphBuild launch onto the Usage chart", async ({
  page,
}) => {
  const store = usageHistoryFile(fixture.home);
  const transcripts = path.join(fixture.home, ".grok/agent-host/projects");
  const sessions = path.join(fixture.home, ".grok/agent-host/sessions");
  const firstLaunch = graphBuildLaunch(
    "SEED-360#graphbuild-first",
    firstSession,
    6,
    fixture.home,
  );
  await test.step("Given Usage already holds a finished GraphBuild launch", async () => {
    keepLaunchStore(fixture.home, { "open-dough": [firstLaunch] });
    writeGraphBuildSession(
      transcripts,
      sessions,
      firstSession,
      parentTurn,
      workerTurn,
    );
    await importUsageHistory(
      makeMe.aUsageImportOptions
        .with({
          home: fixture.home,
          store,
          codexRoots: [],
          claudeRoots: [],
          cursorRoots: [transcripts],
          cursorSessionRoots: [sessions],
        })
        .please(),
    );
  });
  const server = await test.step("And the dashboard is running", () =>
    fixture.start("preview"));
  const usage = await test.step("When the developer opens Usage", () =>
    visitUsage(page, server.baseURL));
  await test.step("And chooses GraphBuild", async () => {
    await usage.showTool("GraphBuild", true);
    await usage.showTool("Codex", false);
    await usage.showsPoints([firstPoint]);
  });
  await test.step("And a later GraphBuild launch finishes with parent and worker usage", () => {
    keepLaunchStore(fixture.home, {
      "open-dough": [
        firstLaunch,
        graphBuildLaunch(
          "SEED-360#graphbuild-next",
          nextSession,
          8,
          fixture.home,
        ),
      ],
    });
    writeGraphBuildSession(
      transcripts,
      sessions,
      nextSession,
      nextParentTurn,
      nextWorkerTurn,
    );
  });
  const lock = `${store}.lock`;
  await test.step("When the developer refreshes Usage", async () => {
    mkdirSync(lock);
    await usage.refresh();
  });
  await test.step("Then Usage says it is checking for new usage", async () => {
    await usage.showsChecking();
  });
  await test.step("When the held Refresh can finish", () => {
    rmSync(lock, { recursive: true });
  });
  await test.step("Then the new GraphBuild point appears once", async () => {
    await usage.showsChecked();
    await usage.showsPoints([firstPoint, nextPoint]);
  });
});
