import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { updateProjectHistory } from "../../server/landedCiKeepEvidence.ts";
import type { GithubEvidence } from "./landedCiRepeatGithubEvidence.ts";
import {
  collectReceiptBuild,
  collectedReceipt,
  repeatPassInputs,
} from "./landedCiRepeatReceipt.ts";
import { readRepeatLedger, source } from "./landedCiRepeatTestData.ts";

test("interruption while the provider reply is lost retains intent and reconciles observed evidence without a resend", async () => {
  const kept = await collectedReceipt();
  const { home, key, original } = kept;
  const runs = new Map<number, GithubEvidence>([[71, { original }]]);
  const stopped = new AbortController();
  let began!: () => void;
  let release!: () => void;
  const submitted = new Promise<void>((resolve) => {
    began = resolve;
  });
  const reply = new Promise<void>((resolve) => {
    release = resolve;
  });
  const reruns: number[] = [];
  const first = repeatPassInputs(
    kept,
    runs,
    {
      repeat: async ({ runId }) => {
        reruns.push(runId);
        began();
        await reply;
        return { kind: "uncertain", reason: "submission-unconfirmed" };
      },
    },
    stopped.signal,
  );
  const collection = collectCiFollowUps(first);
  try {
    await Promise.race([submitted, collection]);
    expect(reruns, "request reached provider").toEqual([71]);
    expect(
      (await readRepeatLedger(home)).landings[key]?.request?.submission.kind,
    ).toBe("intent");
  } finally {
    stopped.abort();
    release();
    await collection;
  }
  expect(
    (await readRepeatLedger(home)).landings[key]?.request?.submission.kind,
  ).toBe("intent");

  runs.set(71, { original, repeat: { seconds: 106 } });
  const restarted = { ...first, signal: new AbortController().signal };
  await collectCiFollowUps(restarted);
  const ledger = await readRepeatLedger(home);
  const { cards } = await followUpAnswer(
    source,
    ledger,
    caseRefresh(),
    restarted.signal,
  );
  expect(cards).toMatchObject([{ kind: "unverified", repeatMs: 106000 }]);
  expect(cards[0]?.explanation).toContain("acceptance is unverified");
  expect(reruns).toEqual([71]);
});

async function reconcileUnverified(
  unavailable: "repeat proof" | "multiple attempts",
) {
  const kept = await collectedReceipt();
  const { home, original } = kept;
  const runs = new Map<number, GithubEvidence>([[71, { original }]]);
  const reruns: number[] = [];
  const pass = repeatPassInputs(kept, runs, {
    repeat: ({ runId }) => {
      reruns.push(runId);
      return Promise.resolve({ kind: "accepted", status: 201 });
    },
    ...(unavailable === "repeat proof"
      ? {
          readProof: () =>
            Promise.resolve(makeMe.aCiProof.unavailable("none").please()),
        }
      : {}),
  });
  await collectCiFollowUps(pass);
  expect(reruns, "initial request").toEqual([71]);
  runs.set(71, {
    original,
    repeat: {
      seconds: 100,
      ...(unavailable === "multiple attempts" ? { attempt: 3 } : {}),
    },
  });
  await collectCiFollowUps(pass);
  const ledger = await readRepeatLedger(home);
  const { cards } = await followUpAnswer(
    source,
    ledger,
    caseRefresh(),
    pass.signal,
  );
  expect(cards[0]?.explanation).toContain(
    unavailable === "repeat proof"
      ? "comparable CI proof is incomplete"
      : "Multiple later attempts",
  );
  expect(cards[0]?.kind).toBe("unverified");
  expect(reruns).toEqual([71]);
}

test("repeat proof retains specific unverified evidence without inventing recovery", async () => {
  await reconcileUnverified("repeat proof");
});

test("multiple attempts retains specific unverified evidence without inventing recovery", async () => {
  await reconcileUnverified("multiple attempts");
});

test("new current reference and history eviction cannot rewrite the frozen decision or substitute the faster repeat", async () => {
  const kept = await collectedReceipt(120);
  const { home, key, original } = kept;
  const runs = new Map<number, GithubEvidence>([[71, { original }]]);
  const reruns: number[] = [];
  const pass = repeatPassInputs(kept, runs, {
    repeat: ({ runId }) => {
      reruns.push(runId);
      return Promise.resolve({ kind: "accepted", status: 201 });
    },
  });
  await collectCiFollowUps(pass);
  expect(reruns).toEqual([71]);
  runs.set(71, { original, repeat: { seconds: 106, status: "in_progress" } });
  await collectCiFollowUps(pass);
  const cards = async () =>
    (
      await followUpAnswer(
        source,
        await readRepeatLedger(home),
        caseRefresh(),
        pass.signal,
      )
    ).cards;
  expect(await cards()).toMatchObject([{ kind: "progress" }]);

  const historyRead = () =>
    performIntentCiHistoryRead(source, undefined, { home });
  const history = await updateProjectHistory(
    source.id,
    (stored) => ({
      ...stored,
      builds: Object.fromEntries(
        Object.entries(stored.builds).map(([buildKey, build]) => {
          if (build.runId === 71 || build.startedAt === undefined)
            return [buildKey, build];
          return [
            buildKey,
            {
              ...build,
              completedAt: new Date(
                Date.parse(build.startedAt) + 300000,
              ).toISOString(),
            },
          ];
        }),
      ),
    }),
    home,
  );
  expect(await historyRead()).toMatchObject({
    answer: { reference: { averageMs: 300000 } },
  });

  runs.set(71, { original, repeat: { seconds: 106 } });
  await collectCiFollowUps({ ...pass, history });
  const frozenCard = {
    kind: "slow",
    originalMs: 120000,
    repeatMs: 106000,
    averageMs: 100000,
  };
  expect(await cards()).toMatchObject([frozenCard]);
  const originalPoint = {
    answer: { reference: { selected: { key: "run/71/1", ms: 120000 } } },
  };
  expect(await historyRead()).toMatchObject(originalPoint);
  const retained = (await readRepeatLedger(home)).landings[key]?.request;
  expect(retained?.reference.averageMs).toBe(100000);

  await updateProjectHistory(
    source.id,
    () => makeMe.aLandedCiHistory.please(),
    home,
  );
  expect((await cards())[0]).toMatchObject(frozenCard);
  await collectReceiptBuild(kept, runs);
  expect(await historyRead()).toMatchObject(originalPoint);
  expect((await cards())[0]).toMatchObject(frozenCard);
  expect(reruns).toEqual([71]);
});
