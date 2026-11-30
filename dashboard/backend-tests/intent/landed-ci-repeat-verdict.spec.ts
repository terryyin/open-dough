// Provider conclusions are raw input to observation.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { githubRepeatProvider } from "../../server/ciFollowUpGithubProvider.ts";
import {
  changeFollowUps,
  followUpKey,
  type RepeatRequest,
} from "../../server/ciFollowUpStore.ts";
import { historyWallTimeMs } from "../../src/landedCiHistory.ts";
import { machineHome } from "../support/landedCiPassInputs.ts";
import {
  heldGithubReads,
  heldRepeatProof,
  type GithubEvidence,
} from "./landedCiRepeatGithubEvidence.ts";
import {
  readRepeatLedger,
  savedRequestEntry,
  source,
  workflow,
} from "./landedCiRepeatTestData.ts";

async function savedVerdicts(
  repeats: readonly {
    run: number;
    repeat: NonNullable<GithubEvidence["repeat"]>;
  }[],
) {
  const home = machineHome();
  const entries = repeats.map(({ run }) => savedRequestEntry(run, 120, 100));
  await changeFollowUps(
    () => ({
      landings: Object.fromEntries(
        entries.map((entry) => [followUpKey(source.id, entry), entry]),
      ),
    }),
    home,
  );
  const runs = new Map<number, GithubEvidence>();
  for (const [index, { run, repeat }] of repeats.entries()) {
    const original = entries[index]?.request;
    if (original?.provider !== "github")
      throw new Error("Expected a kept GitHub request");
    runs.set(run, { original, repeat });
  }
  const rerunRequests: number[] = [];
  const provider = githubRepeatProvider(source, workflow, {
    gh: heldGithubReads(runs),
    repeat: ({ runId }) => {
      rerunRequests.push(runId);
      return Promise.resolve({ kind: "accepted", status: 201 });
    },
    readProof: heldRepeatProof,
  });
  return {
    home,
    runs,
    rerunRequests,
    pass: {
      source,
      home,
      history: makeMe.aLandedCiHistory.please(),
      signal: new AbortController().signal,
      configuredProvider: () => undefined,
      retainedProvider: () => provider,
      matchesStoryCompletion: () => Promise.resolve(false),
    } satisfies Parameters<typeof collectCiFollowUps>[0],
  };
}

function keptComparison(request: RepeatRequest | undefined) {
  return {
    run: request?.original.runId,
    attempt: request?.original.runAttempt,
    originalMs: historyWallTimeMs(
      request?.original.startedAt,
      request?.original.completedAt,
    ),
    averageMs: request?.reference.averageMs,
  };
}

test("saved accepted requests never invent a failure or a success from an absent or unknown completed repeat verdict", async () => {
  const repeats = [
    { run: 71, verdict: undefined, reads: "has no provider verdict" },
    { run: 72, verdict: null, reads: "has no provider verdict" },
    { run: 73, verdict: "neutral", reads: "CI reported neutral" },
    { run: 74, verdict: "skipped", reads: "CI reported skipped" },
    {
      run: 75,
      verdict: "provider-future-state",
      reads: "CI reported provider-future-state",
    },
  ] as const;
  const named = (verdict: string | null | undefined) =>
    `conclusion ${verdict === undefined ? "absent" : String(verdict)}`;
  const { home, runs, rerunRequests, pass } = await savedVerdicts(
    repeats.map(({ run, verdict }) => ({
      run,
      repeat: { seconds: 106, conclusion: verdict },
    })),
  );

  await collectCiFollowUps(pass);
  const held = Object.values((await readRepeatLedger(home)).landings);
  for (const { run, verdict, reads } of repeats) {
    const request = held.find(
      (entry) => entry.request?.original.runId === run,
    )?.request;
    expect(request?.outcome, named(verdict)).toMatchObject({
      kind: "unverified",
      explanation: expect.stringContaining(reads) as unknown,
    });
    expect(request?.outcome.explanation, named(verdict)).not.toContain(
      "failed",
    );
    expect(keptComparison(request)).toEqual({
      run,
      attempt: 1,
      originalMs: 120000,
      averageMs: 100000,
    });
  }

  const undecided = repeats.filter(
    ({ verdict }) => verdict === undefined || verdict === null,
  );
  for (const { run } of undecided) {
    const heldRun = runs.get(run);
    if (heldRun === undefined)
      throw new Error(`Expected kept run ${String(run)}`);
    runs.set(run, {
      original: heldRun.original,
      repeat: { seconds: 106, conclusion: "success" },
    });
  }
  await collectCiFollowUps(pass);
  const decided = Object.values((await readRepeatLedger(home)).landings);
  for (const { run, verdict } of undecided) {
    const outcome = decided.find(
      (entry) => entry.request?.original.runId === run,
    )?.request?.outcome;
    const explanation = `${named(verdict)}, then success`;
    expect(outcome, explanation).toMatchObject({
      kind: "slow",
      explanation: "Possible CI slowdown",
    });
    expect(
      historyWallTimeMs(
        outcome?.repeat?.startedAt,
        outcome?.repeat?.completedAt,
      ),
      explanation,
    ).toBe(106000);
  }
  expect(rerunRequests).toEqual([]);
});

test("saved accepted requests read the outcome their provider repeat decides beside the original and average", async () => {
  const unverified = (naming: string) => ({
    kind: "unverified",
    explanation: expect.stringContaining(naming) as unknown,
  });
  const repeats = [
    {
      run: 71,
      repeat: { seconds: 104 },
      reads: "recovered",
      outcome: {
        kind: "recovered",
        explanation: "CI timing returned to range",
      },
    },
    {
      run: 72,
      repeat: { seconds: 106, conclusion: "failure" },
      reads: "failed",
      outcome: unverified("failed"),
    },
    {
      run: 73,
      repeat: { seconds: 106, conclusion: "cancelled" },
      reads: "cancelled",
      outcome: unverified("cancelled"),
    },
    {
      run: 74,
      repeat: { seconds: 106, full: false },
      reads: "partial proof",
      outcome: unverified("Full comparable repeat is unverified"),
    },
  ];
  const { home, rerunRequests, pass } = await savedVerdicts(repeats);

  await collectCiFollowUps(pass);
  const held = Object.values((await readRepeatLedger(home)).landings);
  for (const { run, reads, outcome } of repeats) {
    const request = held.find(
      (entry) => entry.request?.original.runId === run,
    )?.request;
    expect(request?.outcome, reads).toMatchObject(outcome);
    expect(keptComparison(request)).toEqual({
      run,
      attempt: 1,
      originalMs: 120000,
      averageMs: 100000,
    });
  }
  expect(rerunRequests).toEqual([]);
});
