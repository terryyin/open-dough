import { expect, test } from "vitest";
import { storyB } from "../../../Distribution/tests/support/queued-repository.mjs";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { collectedReceipt, repeatPassInputs } from "./landedCiRepeatReceipt.ts";
import { readRepeatLedger, source } from "./landedCiRepeatTestData.ts";

test("a new104-second Done original is collected with sufficient history without a repeat", async () => {
  const kept = await collectedReceipt(104);
  const reruns: number[] = [];
  const pass = repeatPassInputs(
    kept,
    new Map([[71, { original: kept.original }]]),
    {
      repeat: ({ runId }) => {
        reruns.push(runId);
        return Promise.resolve({ kind: "accepted", status: 201 });
      },
    },
  );
  await collectCiFollowUps(pass);
  expect(
    await performIntentCiHistoryRead(source, undefined, { home: kept.home }),
  ).toMatchObject({
    answer: {
      reference: {
        selected: { key: "run/71/1", ms: 104000 },
        sampleCount: 5,
      },
    },
  });
  expect(reruns).toEqual([]);
});

test("an otherwise eligible receipt for Taken work does not authorize a Done follow-up", async () => {
  const kept = await collectedReceipt(105, storyB);
  const reruns: number[] = [];
  const pass = repeatPassInputs(
    kept,
    new Map([[71, { original: kept.original }]]),
    {
      repeat: ({ runId }) => {
        reruns.push(runId);
        return Promise.resolve({ kind: "accepted", status: 201 });
      },
    },
  );
  await collectCiFollowUps(pass);
  expect(
    await performIntentCiHistoryRead(source, undefined, { home: kept.home }),
  ).toMatchObject({
    answer: {
      reference: {
        selected: { key: "run/71/1", ms: 105000 },
        sampleCount: 5,
      },
    },
  });
  expect(reruns).toEqual([]);
});

test("an eligible Done receipt whose original jobs are incomplete explains why and requests no repeat", async () => {
  const kept = await collectedReceipt();
  const reruns: number[] = [];
  const pass = repeatPassInputs(
    kept,
    new Map([
      [
        71,
        {
          original: kept.original,
          originalJobsAvailable: false,
        },
      ],
    ]),
    {
      repeat: ({ runId }) => {
        reruns.push(runId);
        return Promise.resolve({ kind: "accepted", status: 201 });
      },
    },
  );
  await collectCiFollowUps(pass);
  const ledger = await readRepeatLedger(kept.home);
  const { cards } = await followUpAnswer(
    source,
    ledger,
    caseRefresh(),
    pass.signal,
  );
  expect(cards[0]?.explanation ?? "", "incomplete original jobs").toContain(
    "Original exact-attempt jobs are incomplete",
  );
  expect(reruns).toEqual([]);
});
