import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { IntentCiReadSource } from "../../src/intentCiReadSource.ts";
import {
  landedCiEntryKey,
  type MeasuredEntry,
} from "../../src/landedCiHistory.ts";
import { heldReply } from "./intent-ci-evidence-page.tsx";
import {
  mountJudgedRunProof,
  openDoughSource,
} from "./intent-ci-status-fixtures.ts";
import { intentCiStatus } from "./intent-ci-status-page.ts";
import { historyName, trunkBuild } from "./intent-ci-wall-time-history-page.ts";

test("hovering and focusing read the chart, while activating a mark reads only its evidence", async () => {
  const answer = makeMe.aCiHistoryAnswer
    .measuredBuild({ ...trunkBuild, timeMs: 365_000 })
    .unmeasuredLanding({
      revision: "e1".repeat(20),
      receivedAt: "2026-11-08T12:00:00Z",
      reason: "failed",
      build: { revision: "e1".repeat(20), provenance: "exact", runId: 301 },
    })
    .pleaseMeasured();
  const [measured, gap] = answer.entries;
  if (measured === undefined || gap === undefined)
    throw new Error("Expected a build and a gap");
  const observation = "a".repeat(64);
  const first = heldReply<MeasuredEntry>();
  const second = heldReply<MeasuredEntry>();
  const read = vi
    .fn<IntentCiReadSource["readHistoryEntryEvidence"]>()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  await mountJudgedRunProof({
    entries: [],
    viewport: { width: 390, height: 844 },
    ci: {
      readHistory: () => Promise.resolve({ ...answer, observation }),
      readHistoryEntryEvidence: read,
    },
  });

  const history = page.getByRole("region", { name: historyName, exact: true });
  const chart = history.getByRole("img", {
    name: "CI time without runner waits by build date",
    exact: true,
  });
  const measuredWords = "Nov 5 · 6 min 5 s";
  const gapWords = "Nov 8 · Failed build";
  const measuredMark = history.getByRole("button", {
    name: measuredWords,
    exact: true,
  });
  const gapMark = history.getByRole("button", { name: gapWords, exact: true });
  const evidence = history.getByRole("list", {
    name: "Selected CI entry evidence",
  });
  const reading = history.getByText("Reading selected CI entry evidence…");
  await expect.element(chart).toBeVisible();
  await userEvent.hover(gapMark);
  await expect
    .element(history.getByText(gapWords, { exact: true }))
    .toBeVisible();
  (measuredMark.element() as HTMLButtonElement).focus();
  await expect
    .element(history.getByText(measuredWords, { exact: true }))
    .toBeVisible();
  expect(read).not.toHaveBeenCalled();

  await userEvent.keyboard("{Enter}");
  await expect.element(reading).toBeVisible();
  await expect.element(measuredMark).toHaveAttribute("aria-pressed", "true");
  expect(
    read.mock.calls.map(([source, seen, key]) => [source.id, seen, key]),
  ).toEqual([[openDoughSource.id, observation, landedCiEntryKey(measured)]]);

  await gapMark.click();
  await expect.element(gapMark).toHaveAttribute("aria-pressed", "true");
  await expect
    .element(history.getByText(gapWords, { exact: true }))
    .toBeVisible();
  expect(read.mock.calls.map(([, seen, key]) => [seen, key])).toEqual([
    [observation, landedCiEntryKey(measured)],
    [observation, landedCiEntryKey(gap)],
  ]);
  expect(read.mock.calls[0]?.[3].aborted).toBe(true);
  first.resolve(measured);
  await userEvent.hover(measuredMark);
  await expect.element(reading).toBeVisible();
  await expect.element(evidence).not.toBeInTheDocument();
  expect(read).toHaveBeenCalledTimes(2);

  second.resolve(gap);
  const run = evidence.getByRole("link", { name: "Run 301 · attempt 1" });
  await expect
    .element(run)
    .toHaveAttribute("href", "https://ci.invalid/runs/301");
  await expect
    .element(evidence.getByRole("listitem"))
    .toHaveTextContent(
      "Nov 8 · Failed · exact revision e1e1e1e · Run 301 · attempt 1",
    );
  await expect.element(gapMark).toHaveAttribute("aria-pressed", "true");
  await expect.element(chart).toBeVisible();
});

test("a failed selected entry can retry while a newly shown observation clears the old selection", async () => {
  const answer = makeMe.aCiHistoryAnswer
    .measuredBuild({ ...trunkBuild, timeMs: 365_000 })
    .pleaseMeasured();
  const saved = answer.entries[0];
  if (saved === undefined) throw new Error("Expected a recorded build");
  let observation = "a".repeat(64);
  const retry = heldReply<MeasuredEntry>();
  const read = vi
    .fn<IntentCiReadSource["readHistoryEntryEvidence"]>()
    .mockRejectedValueOnce(new Error("Evidence is temporarily unavailable."))
    .mockReturnValueOnce(retry.promise)
    .mockResolvedValueOnce(saved);
  await mountJudgedRunProof({
    entries: [],
    ci: {
      readHistory: () => Promise.resolve({ ...answer, observation }),
      readHistoryEntryEvidence: read,
    },
  });

  const history = page.getByRole("region", { name: historyName, exact: true });
  const mark = history.getByRole("button", {
    name: "Nov 5 · 6 min 5 s",
    exact: true,
  });
  const list = history.getByRole("list", {
    name: "Selected CI entry evidence",
  });
  const reading = history.getByText("Reading selected CI entry evidence…");
  await mark.click();
  await expect
    .element(history.getByRole("alert"))
    .toHaveTextContent("Evidence is temporarily unavailable.");
  await history
    .getByRole("button", { name: "Retry selected evidence" })
    .click();
  await expect.element(reading).toBeVisible();
  expect(read.mock.calls.map(([, seen]) => seen)).toEqual([
    observation,
    observation,
  ]);

  observation = "b".repeat(64);
  await intentCiStatus().checkAgain();
  await expect.element(mark).toHaveAttribute("aria-pressed", "false");
  expect(read.mock.calls[1]?.[3].aborted).toBe(true);
  retry.resolve(saved);
  await expect.element(list).not.toBeInTheDocument();
  await expect.element(mark).toBeVisible();
  await mark.click();
  await expect
    .element(list.getByRole("link", { name: "Run 41 · attempt 1" }))
    .toBeVisible();
  expect(read.mock.calls[2]?.slice(1, 3)).toEqual([
    observation,
    landedCiEntryKey(saved),
  ]);
});
