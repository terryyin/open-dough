// Choosing GraphBuild shows its Token index, tariff and third trace, keeps
// filters whose values still exist, and leaves Codex and Claude Code answers
// unchanged. The empty Tools prompt names GraphBuild with the other tools.
// A missing worker gap is named on the partial task; a launch with no usage
// record is counted as unavailable.
import { afterEach, beforeEach, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { UsageSource } from "../../src/usageSource.ts";
import type { TokenIndexCohort } from "../../src/usageTokenIndex.ts";
import { mountUsage } from "./system-settings-usage-page.ts";

const grok = { id: "grok-4.7", name: "Grok 4.7" };
const sol = { id: "gpt-6.1-sol", name: "GPT-6.1 Sol" };
const opus = { id: "claude-opus-5-5", name: "Claude Opus 5.5" };
const graphBuildTariff =
  "Grok 4.7 rate card read 2026-12-24 · standard speed · Grok 4.7 input-token equivalents";
const graphBuildNote = "Fast and long-context surcharges are not observed";
const codexTariff = "Codex test rate card";
const claudeTariff = "Claude test rate card";
const claudeNote =
  "Not included: background agent-view row summaries, recaps and idle compaction";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-15T12:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const source: UsageSource = {
  read: (cohort: TokenIndexCohort) => {
    if (cohort.tool === "cursor") {
      const indexes =
        cohort.model === null || cohort.model === grok.id ? [4_950] : [];
      return Promise.resolve(
        makeMe.aTokenIndexAnswer
          .with({ indexes })
          .withTask(0, { observed: { model: grok, effort: "high" } })
          .offering({ models: [grok], efforts: ["high", "xhigh"] })
          .underTariff(graphBuildTariff)
          .forCohort(cohort)
          .please(),
      );
    }
    if (cohort.tool === "claude") {
      return Promise.resolve(
        makeMe.aTokenIndexAnswer
          .with({ indexes: [6_000] })
          .withTask(0, { observed: { model: opus, effort: "high" } })
          .offering({ models: [opus], efforts: ["high"] })
          .underTariff(claudeTariff)
          .forCohort(cohort)
          .please(),
      );
    }
    return Promise.resolve(
      makeMe.aTokenIndexAnswer
        .with({ indexes: [1_950] })
        .offering({ models: [sol], efforts: ["xhigh", "high"] })
        .underTariff(codexTariff)
        .forCohort(cohort)
        .please(),
    );
  },
  refresh: () => Promise.resolve(),
};

test("choosing GraphBuild shows its tariff, points and third trace, keeps filters that still exist, and leaves Codex and Claude Code unchanged", async () => {
  const usage = await mountUsage(source);
  await usage.showsTools({
    Codex: true,
    "Claude Code": false,
    GraphBuild: false,
  });
  await usage.showsPoints(["Nov 1 · Codex · 1,950"]);
  await usage.showsTariff(codexTariff);
  await usage.choose("Effort", "high");
  await usage.showsCohort({ Effort: "high" });

  await usage.showTool("GraphBuild", true);
  await usage.showsToolSummaries(["Codex", "GraphBuild"]);
  await usage.showsCohort({ Effort: "high" });
  await usage.showTool("Codex", false);
  await usage.showsTools({
    Codex: false,
    "Claude Code": false,
    GraphBuild: true,
  });
  await usage.showsToolSummaries(["GraphBuild"]);
  await usage.showsPoints(["Nov 1 · GraphBuild · 4,950"]);
  await usage.showsTariff(graphBuildTariff);
  await usage.showsToolNotes([graphBuildTariff, graphBuildNote], "GraphBuild");
  await usage.chart.showsSummarySwatches(["GraphBuild"]);
  await usage.offers("Model", ["All models", grok.name]);
  await usage.choose("Model", grok.name);
  await usage.showsPoints(["Nov 1 · GraphBuild · 4,950"]);
  await usage.showsCohort({
    "Launch workflow": "Execution",
    Model: grok.name,
    Effort: "high",
  });

  await usage.showTool("GraphBuild", false);
  await usage.showTool("Codex", true);
  await usage.showsToolSummaries(["Codex"]);
  await usage.showsPoints(["Nov 1 · Codex · 1,950"]);
  await usage.showsTariff(codexTariff);
  await usage.showsCohort({ Model: "All models", Effort: "high" });

  await usage.showTool("Codex", false);
  await usage.showTool("Claude Code", true);
  await usage.showsToolSummaries(["Claude Code"]);
  await usage.showsPoints(["Nov 1 · Claude Code · 6,000"]);
  await usage.showsToolNotes([claudeTariff, claudeNote], "Claude Code");

  await usage.showTool("Claude Code", false);
  await usage.showsSelectToolPrompt();
});

test("GraphBuild names a missing worker gap on the partial task", async () => {
  const source: UsageSource = {
    read: (cohort: TokenIndexCohort) => {
      if (cohort.tool === "cursor") {
        return Promise.resolve(
          makeMe.aTokenIndexAnswer
            .with({ indexes: [4_950, 3_000] })
            .withTask(0, { observed: { model: grok, effort: "high" } })
            .withTask(1, {
              observed: { model: grok, effort: "high" },
              coverage: {
                kind: "partial",
                gaps: ["missing-worker-evidence"],
              },
            })
            .offering({ models: [grok], efforts: ["high"] })
            .underTariff(graphBuildTariff)
            .forCohort(cohort)
            .please(),
        );
      }
      return Promise.resolve(
        makeMe.aTokenIndexAnswer
          .with({ indexes: [1_950] })
          .underTariff(codexTariff)
          .forCohort(cohort)
          .please(),
      );
    },
    refresh: () => Promise.resolve(),
  };

  const usage = await mountUsage(source);
  await usage.showTool("GraphBuild", true);
  await usage.showTool("Codex", false);
  await usage.showsPoints([
    "Nov 1 · GraphBuild · 4,950",
    "Nov 2 · GraphBuild · 3,000 · Partial",
  ]);
  await usage.showsCohortNote(
    "2 tasks · 1 partial · Last 30 days",
    "GraphBuild",
  );
  await usage.selectPoint("Nov 2 · GraphBuild · 3,000 · Partial", "pointer");
  await usage.showsFact("Coverage", "Partial · Worker usage missing");
  await usage.showsFact("Token index", "3,000");
});

test("GraphBuild counts a launch with no usage record as unavailable", async () => {
  const source: UsageSource = {
    read: (cohort: TokenIndexCohort) => {
      if (cohort.tool === "cursor") {
        return Promise.resolve(
          makeMe.aTokenIndexAnswer
            .with({ indexes: [4_950] })
            .withTask(0, { observed: { model: grok, effort: "high" } })
            .withUnavailableTasks(1)
            .offering({ models: [grok], efforts: ["high"] })
            .underTariff(graphBuildTariff)
            .forCohort(cohort)
            .please(),
        );
      }
      return Promise.resolve(
        makeMe.aTokenIndexAnswer
          .with({ indexes: [1_950] })
          .underTariff(codexTariff)
          .forCohort(cohort)
          .please(),
      );
    },
    refresh: () => Promise.resolve(),
  };

  const usage = await mountUsage(source);
  await usage.showTool("GraphBuild", true);
  await usage.showTool("Codex", false);
  await usage.showsPoints(["Nov 1 · GraphBuild · 4,950"]);
  await usage.showsCohortNote(
    "2 tasks · 1 usage unavailable · Last 30 days",
    "GraphBuild",
  );
});
