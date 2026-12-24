// GraphBuild pricing in Grok 4.7 input-token equivalents. The 2026-12-24 rate
// card lists input $2, cache read $0.50 and output $6 per 1M tokens; cache
// writes take the input rate. Fast and 500k stay unpriced.
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  readTokenIndex,
  tokenIndexAnswer,
} from "../../server/tokenIndexRead.ts";
import { usageTariffs } from "../../server/usageTariffs.ts";
import { defaultCohort } from "../../src/usageTokenIndex.ts";

const grok = "grok-4.7";
const inputRate = 2;
const cacheReadRate = 0.5;
const outputRate = 6;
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
}) =>
  (uncachedInput * inputRate +
    cacheWrite * inputRate +
    cacheRead * cacheReadRate +
    output * outputRate) /
  inputRate;

const cursorCohort = { ...defaultCohort, tool: "cursor" as const };
const reading = {
  projects: [makeMe.aPublishedSource.openDough.please()],
  launches: new Map(),
  checkedAt: null,
};
const cursorReading = { ...reading, tariff: usageTariffs.cursor };
const grokUsage = {
  model: grok,
  tokens: {
    uncachedInput: 1_000,
    cacheRead: 4_000,
    cacheWrite: 200,
    output: 100,
  },
};
const workerUsage = {
  model: grok,
  root: false,
  tokens: { uncachedInput: 500, cacheRead: 1_000, output: 50 },
};

test("GraphBuild weighs its finished dashboard launches under the GraphBuild tariff, workers at their own model, and leaves Codex and Claude answers as they were", async () => {
  const codex = makeMe.aSummaryTask.identifiedAs("codex").please();
  const claude = makeMe.aSummaryTask
    .identifiedAs("claude")
    .with({ host: "claude" })
    .withUsage({
      model: "claude-opus-5-5",
      tier: "standard",
      tokens: { uncachedInput: 1_000, cacheRead: 10_000, output: 100 },
    })
    .please();
  const summary = makeMe.aUsageTaskSummary
    .with({
      tasks: [
        codex,
        claude,
        makeMe.aSummaryTask
          .identifiedAs("with-worker")
          .inGraphBuild()
          .endedAt("2026-12-02T12:00:00.000Z")
          .withUsage(grokUsage)
          .withUsage(workerUsage)
          .please(),
        makeMe.aSummaryTask
          .identifiedAs("grok-root")
          .inGraphBuild()
          .endedAt("2026-12-03T12:00:00.000Z")
          .withUsage(grokUsage)
          .please(),
        makeMe.aSummaryTask
          .identifiedAs("refinement")
          .inGraphBuild()
          .with({ workflow: "refinement" })
          .withUsage(grokUsage)
          .please(),
      ],
    })
    .please();
  const load = (tool: "codex" | "claude" | "cursor") => ({
    ...reading,
    summary,
    tariff: usageTariffs[tool],
  });
  const codexBefore = tokenIndexAnswer(load("codex"), defaultCohort);
  const claudeBefore = tokenIndexAnswer(load("claude"), {
    ...defaultCohort,
    tool: "claude",
  });

  const answer = await readTokenIndex(
    "GET",
    new URLSearchParams("tool=cursor"),
    load,
  );
  expect(answer.cohort).toEqual(cursorCohort);
  expect(answer.tasks.map(({ id, index }) => [id, index])).toEqual([
    [
      "with-worker",
      grokIndex(grokUsage.tokens) + grokIndex(workerUsage.tokens),
    ],
    ["grok-root", grokIndex(grokUsage.tokens)],
  ]);
  expect(answer.tariff.version).toBe(usageTariffs.cursor.version);
  expect(answer.tasks[0]?.observed.model).toEqual({
    id: grok,
    name: "Grok 4.7",
  });
  expect(answer.tasks[0]?.substitutions).toBeUndefined();
  const grokOnly = tokenIndexAnswer(
    { ...cursorReading, summary },
    { ...cursorCohort, model: grok },
  );
  expect(grokOnly.tasks.map(({ id }) => id)).toEqual([
    "with-worker",
    "grok-root",
  ]);
  expect(tokenIndexAnswer(load("codex"), defaultCohort)).toEqual(codexBefore);
  expect(
    tokenIndexAnswer(load("claude"), { ...defaultCohort, tool: "claude" }),
  ).toEqual(claudeBefore);
});

test("a Fast or 500k GraphBuild model leaves its task without a point, counted unpriced, and is not estimated at standard rates", async () => {
  const load = vi.fn();
  const summary = makeMe.aUsageTaskSummary
    .with({
      tasks: [
        makeMe.aSummaryTask
          .identifiedAs("fast-root")
          .inGraphBuild()
          .withUsage({
            ...grokUsage,
            model: "grok-4.7-fast",
          })
          .please(),
        makeMe.aSummaryTask
          .identifiedAs("fast-worker")
          .inGraphBuild()
          .withUsage(grokUsage)
          .withUsage({ ...workerUsage, model: "grok-4.7-fast" })
          .please(),
        makeMe.aSummaryTask
          .identifiedAs("long-context")
          .inGraphBuild()
          .withUsage({
            ...grokUsage,
            model: "grok-4.7-500k",
          })
          .please(),
        makeMe.aSummaryTask
          .identifiedAs("priced")
          .inGraphBuild()
          .withUsage(grokUsage)
          .please(),
      ],
    })
    .please();

  const answer = await readTokenIndex(
    "GET",
    new URLSearchParams("tool=cursor&workflow=execution"),
    (tool) => {
      load(tool);
      return { ...reading, summary, tariff: usageTariffs[tool] };
    },
  );
  expect(load).toHaveBeenCalledWith("cursor");
  expect(
    answer.tasks.map(({ id, index, substitutions }) => [
      id,
      index,
      substitutions,
    ]),
  ).toEqual([["priced", grokIndex(grokUsage.tokens), undefined]]);
  expect(answer.unpriced).toBe(3);
  expect(answer.average).toEqual([]);
});
