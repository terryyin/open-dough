import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  parseIntentCiHistoryRead,
  performIntentCiHistoryRead,
} from "../../server/intentCiHistoryRead.ts";
import { historyMeasure } from "../../src/ciHistoryMeasureCapability.ts";
import {
  landedCiEntryKey,
  landedCiHistorySchema,
} from "../../src/landedCiHistory.ts";
import {
  changedHistoryObservation,
  projectCiHistoryGlanceSchema,
} from "../../src/projectCiHistory.ts";
import { keepLandedCiHistory } from "../../test-support/support/landedCiHistory.ts";
import {
  failedRevision,
  glanceSource,
  historyAnswer,
  keepGlanceHistory,
  landedRevision,
} from "../support/retainedGlanceHistory.ts";

let home = "";
beforeEach(async () => {
  home = mkdtempSync(path.join(tmpdir(), "ci-project-entry-"));
  await keepGlanceHistory(home);
});
afterEach(() => {
  if (home !== "") rmSync(home, { recursive: true, force: true });
  home = "";
});

const measured = {
  "gap-reasons": "timing-basis",
  [historyMeasure.name]: historyMeasure.value,
};

const chart = async () =>
  projectCiHistoryGlanceSchema.parse(
    await historyAnswer(home, { ...measured, history: "glance" }),
  );

function entryRead(observation: string, entry: string) {
  const named = parseIntentCiHistoryRead(
    new URLSearchParams({
      intent: "ci-history",
      ...measured,
      history: "evidence",
      observation,
      entry,
    }),
  );
  if (named?.kind !== "intent-ci-history")
    throw new Error("Expected admitted chart entry read");
  return named;
}

test.each([
  { revision: landedRevision, kind: "point", runId: 7 },
  { revision: failedRevision, kind: "gap", runId: 5 },
])(
  "the $kind mark reads one retained entry with its run evidence",
  async ({ revision, kind, runId }) => {
    const shown = await chart();
    const full = landedCiHistorySchema.parse(
      await historyAnswer(home, measured),
    );
    const selected = shown.entries.find((entry) => entry.revision === revision);
    const expected = full.entries.find((entry) => entry.revision === revision);
    if (selected === undefined || expected === undefined)
      throw new Error("Expected the chosen mark in the retained fixture");
    expect(expected).toMatchObject(
      kind === "point"
        ? { kind, runId, runAttempt: 1 }
        : { kind, reason: "failed", build: { runId, runAttempt: 1 } },
    );
    await expect(
      performIntentCiHistoryRead(
        glanceSource,
        entryRead(shown.observation, landedCiEntryKey(selected)),
        { home },
      ),
    ).resolves.toEqual({
      kind: "answered",
      answer: { observation: shown.observation, entry: expected },
    });
  },
);

test("an entry outside the shown observation or project cannot answer", async () => {
  const shown = await chart();
  const first = shown.entries[0];
  if (first === undefined) throw new Error("Expected a recorded build");
  const selected = entryRead(shown.observation, landedCiEntryKey(first));
  const other = makeMe.aPublishedSource
    .with({ ...glanceSource, repository: "other/repository" })
    .please();
  const stale = {
    kind: "refused",
    status: 409,
    message: changedHistoryObservation,
  };
  await expect(
    performIntentCiHistoryRead(other, selected, { home }),
  ).resolves.toEqual(stale);

  await keepLandedCiHistory(home, makeMe.aLandedCiHistory.please());
  await expect(
    performIntentCiHistoryRead(glanceSource, selected, { home }),
  ).resolves.toEqual(stale);
  const empty = await chart();
  await expect(
    performIntentCiHistoryRead(
      glanceSource,
      entryRead(empty.observation, landedCiEntryKey(first)),
      { home },
    ),
  ).resolves.toMatchObject({ kind: "refused", status: 404 });
});
