// The mounted Project Intent read keeps chart, judgment and Proof usable while
// a window's requested evidence settles, fails, or becomes stale.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { ProjectCiHistoryEvidence } from "../../src/projectCiHistory.ts";
import { heldReply } from "./intent-ci-evidence-page.tsx";
import { mountIntentCiPage } from "./intent-ci-page-mount.ts";
import {
  inertCiReads,
  judgedStatus,
  mountJudgedRunProof,
  openDoughSource,
  unconfiguredIntentReads,
} from "./intent-ci-status-fixtures.ts";
import { intentCiStatus } from "./intent-ci-status-page.ts";
import { historyName, trunkBuild } from "./intent-ci-wall-time-history-page.ts";

test("a failed window can retry while a superseded reply cannot replace the new evidence", async () => {
  const first = {
    ...makeMe.aCiHistoryAnswer
      .measuredBuild({ ...trunkBuild, timeMs: 365_000 })
      .pleaseMeasured(),
    observation: "a".repeat(64),
  };
  const second = {
    ...makeMe.aCiHistoryAnswer
      .measuredBuild({ ...trunkBuild, runId: 42, timeMs: 180_000 })
      .pleaseMeasured(),
    observation: "b".repeat(64),
  };
  let history = first;
  const asks: { observation: string; signal: AbortSignal }[] = [];
  const retry = heldReply<ProjectCiHistoryEvidence>();
  const replacement = heldReply<ProjectCiHistoryEvidence>();
  await mountJudgedRunProof({
    entries: [],
    judgment: { subject: "Result landed.txt" },
    ci: {
      readHistory: () => Promise.resolve(history),
      readHistoryEvidence: (...[, observation, signal]) => {
        asks.push({ observation, signal });
        if (asks.length === 1)
          return Promise.reject(
            new Error("Evidence is temporarily unavailable."),
          );
        return asks.length === 2 ? retry.promise : replacement.promise;
      },
    },
  });

  const ci = intentCiStatus();
  const region = page.getByRole("region", { name: historyName });
  const latest = region.getByRole("definition");
  const disclosure = region.getByText("Builds and evidence", { exact: true });
  const evidence = region.getByRole("list", { name: "Builds and evidence" });
  await expect.element(latest).toHaveTextContent("6 min 5 s");
  expect(asks).toEqual([]);

  await disclosure.click();
  await expect
    .element(region.getByRole("alert"))
    .toHaveTextContent("Evidence is temporarily unavailable.");
  await expect.element(latest).toHaveTextContent("6 min 5 s");
  await expect
    .element(ci.panel.getByText("Passed at a1b2c3d (Result landed.txt)"))
    .toBeVisible();
  await expect
    .element(ci.panel.getByRole("region", { name: "Proof" }))
    .toBeVisible();

  await region.getByRole("button", { name: "Retry evidence" }).click();
  await expect
    .element(region.getByRole("status"))
    .toHaveTextContent("Reading CI history evidence…");
  await expect.element(evidence).not.toBeInTheDocument();
  expect(asks.map(({ observation }) => observation)).toEqual([
    first.observation,
    first.observation,
  ]);

  history = second;
  await ci.checkAgain();
  await expect.element(latest).toHaveTextContent("3 min");
  await expect
    .poll(() => asks.map(({ observation }) => observation))
    .toEqual([first.observation, first.observation, second.observation]);
  expect(asks[1]?.signal.aborted).toBe(true);

  replacement.resolve(second);
  await expect
    .element(evidence.getByRole("link", { name: "Run 42 · attempt 1" }))
    .toBeVisible();
  retry.resolve(first);
  await expect
    .element(evidence.getByRole("link", { name: "Run 41 · attempt 1" }))
    .not.toBeInTheDocument();
  await expect
    .element(evidence.getByRole("link", { name: "Run 42 · attempt 1" }))
    .toBeVisible();
});

test("changing projects abandons the previous disclosure while the new chart opens closed", async () => {
  const other = makeMe.aPublishedSource
    .with({
      id: "other",
      label: "Other project",
      repository: "team/other",
    })
    .please();
  const observation = "a".repeat(64);
  const first = {
    ...makeMe.aCiHistoryAnswer
      .measuredBuild({ ...trunkBuild, timeMs: 365_000 })
      .pleaseMeasured(),
    observation,
  };
  const second = {
    ...makeMe.aCiHistoryAnswer
      .measuredBuild({ ...trunkBuild, runId: 42, timeMs: 180_000 })
      .pleaseMeasured(),
    observation,
  };
  const held = heldReply<ProjectCiHistoryEvidence>();
  const asks: { source: string; signal: AbortSignal }[] = [];
  const opened = await mountIntentCiPage({
    work: makeMe.aPublishedWork
      .of(openDoughSource)
      .at(trunkBuild.revision)
      .please(),
    otherWork: [
      makeMe.aPublishedWork.of(other).at(trunkBuild.revision).please(),
    ],
    reads: {
      intent: unconfiguredIntentReads,
      ci: inertCiReads({
        readStatus: () =>
          Promise.resolve(
            judgedStatus("main", "pass", trunkBuild.revision, "Add login"),
          ),
        readHistory: (source) =>
          Promise.resolve(source.id === other.id ? second : first),
        readHistoryEvidence: (...[source, , signal]) => {
          asks.push({ source: source.id, signal });
          return source.id === other.id
            ? Promise.resolve(second)
            : held.promise;
        },
      }),
    },
  });
  const history = page.getByRole("region", { name: historyName });
  const latest = history.getByRole("definition");
  const disclosure = history.getByText("Builds and evidence", { exact: true });
  const evidence = history.getByRole("list", { name: "Builds and evidence" });

  await expect.element(latest).toHaveTextContent("6 min 5 s");
  await disclosure.click();
  await expect
    .poll(() => asks.map(({ source }) => source))
    .toEqual([openDoughSource.id]);
  await opened.showWork(
    makeMe.aPublishedWork.of(other).at(trunkBuild.revision).please(),
  );
  await expect.element(latest).toHaveTextContent("3 min");
  expect(asks[0]?.signal.aborted).toBe(true);
  held.resolve(first);
  await expect.element(evidence).not.toBeInTheDocument();
  expect(asks.map(({ source }) => source)).toEqual([openDoughSource.id]);

  await disclosure.click();
  await expect
    .element(evidence.getByRole("link", { name: "Run 42 · attempt 1" }))
    .toBeVisible();
  expect(asks.map(({ source }) => source)).toEqual([
    openDoughSource.id,
    other.id,
  ]);
});
