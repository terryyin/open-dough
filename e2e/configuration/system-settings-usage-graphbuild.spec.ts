// GraphBuild Usage over a store the offline import filled from session
// usage.json: choose GraphBuild, read its tariff, points and third trace, then
// Codex and Claude Code still show the answers they had before.
import path from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { usageHistoryFile } from "../../dashboard/server/usageHistory.ts";
import { importUsageHistory } from "../../dashboard/server/usageImport.ts";
import { usageTariffs } from "../../dashboard/server/usageTariffs.ts";
import { keepLaunchStore } from "../../dashboard/test-support/support/launchStore.ts";
import { test } from "../../dashboard/test-support/support/pageTest.ts";
import { systemSettingsMachine } from "../../dashboard/test-support/support/systemSettingsMachine.ts";
import { visitUsage } from "../../dashboard/test-support/support/systemSettingsUsagePage.ts";
import {
  writeClaudeSession,
  writeCodexSession,
  writeCursorSessionUsage,
} from "../../dashboard/test-support/usage-history/importHarness.ts";

const day = (date: number) =>
  `2026-11-${String(date).padStart(2, "0")}T12:00:00.000Z`;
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
const graphBuildPoint = `Nov 6 · GraphBuild · ${graphBuildIndex.toLocaleString("en-US")}`;
const graphBuildNote = "Fast and long-context surcharges are not observed";
let fixture: ReturnType<typeof systemSettingsMachine>;
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-15T12:00:00.000Z") });
  fixture = systemSettingsMachine();
});
test.afterEach(async () => fixture.close());

const claudeReference = "5f0c6a52-6a1b-4c39-9f43-0d8b1c2e7a12";
const cursorSession = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const parentTurn = "3843d8e1-471d-4661-8be7-6cbe8952f25c";
const workerTurn = "usage:b36ffce7-66d5-418f-8af5-ac7b46263b50:1279:0:1";

test("choosing GraphBuild shows its imported Token index, and Codex and Claude Code stay unchanged", async ({
  page,
}) => {
  const claudeRoot = path.join(fixture.home, ".claude/projects/open-dough");
  const codexRoot = path.join(fixture.home, ".codex/sessions");
  const cursorRoot = path.join(fixture.home, ".grok/agent-host/projects");
  const cursorSessions = path.join(fixture.home, ".grok/agent-host/sessions");
  const codexLaunch = makeMe.aLaunchRecord
    .executing({ identity: "SEED-9#codex", title: "codex launch" })
    .inCodexSession({ sessionId: "codex-launch" })
    .launchedAt(day(6))
    .withFirstInput({ state: "confirmed", turnId: "first-turn" })
    .completedWith({ message: "", receivedAt: day(6) })
    .please();
  const claudeLaunch = makeMe.aLaunchRecord
    .executing({ identity: "SEED-9#claude", title: "claude launch" })
    .inClaudeSession({ sessionId: "claude-launch" })
    .reportingThrough({
      origin: "http://localhost:4318",
      reference: claudeReference,
      command: "report",
    })
    .completedWith({ message: "", receivedAt: day(6) })
    .please();
  const graphBuildLaunch = makeMe.aLaunchRecord
    .executing({
      identity: "SEED-360#view-cursor-task-token-usage",
      title: "graphbuild launch",
    })
    .inCursorSession({
      sessionId: cursorSession,
      continuation: { workspace: fixture.home },
    })
    .launchedAt(day(6))
    .completedWith({ message: "", receivedAt: day(6) })
    .please();
  keepLaunchStore(fixture.home, {
    "open-dough": [codexLaunch, claudeLaunch, graphBuildLaunch],
  });
  writeCodexSession(
    path.join(codexRoot, "2026/11"),
    makeMe.aCodexRollout
      .forSession("codex-launch")
      .withTurnContext("first-turn", "gpt-6.1-sol", "xhigh")
      .withResponse("first-turn", "codex-response", {
        input_tokens: 10_000,
        cached_input_tokens: 9_000,
        cache_write_input_tokens: 0,
        output_tokens: 100,
      })
      .please(),
  );
  writeClaudeSession(
    claudeRoot,
    makeMe.aClaudeTranscript
      .forSession("claude-launch")
      .withLaunchInput({
        reference: claudeReference,
        command: "report",
        role: true,
      })
      .withAssistant({
        uuid: "claude-response",
        messageId: "msg-claude",
        model: "claude-opus-5-5",
        effort: "high",
        usage: {
          input_tokens: 1_000,
          cache_read_input_tokens: 10_000,
          cache_creation_input_tokens: 2_000,
          cache_creation: {
            ephemeral_5m_input_tokens: 0,
            ephemeral_1h_input_tokens: 2_000,
          },
          output_tokens: 100,
          speed: "standard",
        },
      })
      .please(),
  );
  writeCursorSessionUsage(
    cursorSessions,
    makeMe.aCursorSessionUsage
      .forSession(cursorSession)
      .withEffort("high")
      .withTurn({
        turnId: parentTurn,
        inputTokens: 10_000,
        cachedReadTokens: 9_000,
        outputTokens: 100,
        model: "grok-4.7",
      })
      .withWorkerTurn({
        turnId: workerTurn,
        inputTokens: 2_000,
        cachedReadTokens: 1_000,
        outputTokens: 50,
        model: "grok-4.7",
      })
      .please(),
  );
  await importUsageHistory(
    makeMe.aUsageImportOptions
      .with({
        home: fixture.home,
        store: usageHistoryFile(fixture.home),
        codexRoots: [codexRoot],
        claudeRoots: [claudeRoot],
        cursorRoots: [cursorRoot],
        cursorSessionRoots: [cursorSessions],
      })
      .please(),
  );
  const server = await fixture.start("preview");
  const usage = await visitUsage(page, server.baseURL);
  await usage.showsTools({
    Codex: true,
    "Claude Code": false,
    GraphBuild: false,
  });
  await usage.showsPoints(["Nov 6 · Codex · 1,950"]);
  await usage.showsTariff(usageTariffs.codex.label);
  await usage.showsCohort({
    "Launch workflow": "Execution",
    Model: "All models",
    Effort: "Any effort",
  });

  await usage.showTool("GraphBuild", true);
  await usage.showsCohort({
    "Launch workflow": "Execution",
    Model: "All models",
    Effort: "Any effort",
  });
  await usage.showTool("Codex", false);
  await usage.showsTools({
    Codex: false,
    "Claude Code": false,
    GraphBuild: true,
  });
  await usage.showsPoints([graphBuildPoint]);
  await usage.showsTariff(usageTariffs.cursor.label);
  await usage.showsToolNotes([usageTariffs.cursor.label, graphBuildNote]);
  await usage.showsSquareTrace(1);
  await usage.showsCohortNote("1 task · Last 30 days", "GraphBuild");
  await usage.choose("Model", "Grok 4.7");
  await usage.showsPoints([graphBuildPoint]);

  await usage.showTool("GraphBuild", false);
  await usage.showTool("Codex", true);
  await usage.showsPoints(["Nov 6 · Codex · 1,950"]);
  await usage.showsTariff(usageTariffs.codex.label);
  await usage.showsCohort({ Model: "All models", Effort: "Any effort" });

  await usage.showTool("Codex", false);
  await usage.showTool("Claude Code", true);
  await usage.showsPoints(["Nov 6 · Claude Code · 6,000"]);
  await usage.showsTariff(usageTariffs.claude.label);
});
