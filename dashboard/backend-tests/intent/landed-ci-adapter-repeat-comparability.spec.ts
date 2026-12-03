import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RepeatChanges } from "./landedCiAdapterRepeatData.ts";
import { adapterRepeatEvidence } from "./landedCiAdapterRepeatEvidence.ts";

async function expectKeptVerdict(
  scenario: Awaited<ReturnType<typeof adapterRepeatEvidence>>,
  explanation: string,
  unattributed = false,
) {
  for (let reading = 0; reading < 2; reading += 1) {
    await scenario.collect();
    const request = await scenario.request();
    expect(request?.provider).toBe("adapter");
    expect(request?.outcome.kind).toBe("unverified");
    expect(request?.outcome.explanation).toContain(explanation);
    if (unattributed) {
      expect(request?.outcome.observed).toBeUndefined();
      expect(request?.outcome.repeat).toBeUndefined();
    }
    expect(scenario.rebuildRequests).toHaveLength(1);
    scenario.restartReader();
  }
  await scenario.collect();
  expect(scenario.rebuildRequests).toHaveLength(1);
}

async function remainsUnverified(changes: RepeatChanges, explanation: string) {
  const scenario = await adapterRepeatEvidence();
  await scenario.collect();
  expect(scenario.rebuildRequests).toHaveLength(1);
  scenario.setRepeat(106, changes);
  await expectKeptVerdict(scenario, explanation);
}
const mismatches = {
  "another revision": [
    { sha: "f".repeat(40) },
    "does not match the original check, context or revision",
  ],
  "another check": [
    { check: "unit-only" },
    "does not match the original check, context or revision",
  ],
  "another context": [
    { context: "pull-request" },
    "does not match the original check, context or revision",
  ],
  "unaccepted identity": [
    { attemptId: "attempt:unrelated" },
    "accepted repeat attempt has not been observed",
  ],
  "failed repeat": [{ outcome: "failure" }, "observed repeat failed (failure)"],
  "cancelled repeat": [
    { outcome: "incomplete" },
    "observed repeat was cancelled",
  ],
  "missing start": [
    { without: ["startedAt"] },
    "missing or inconsistent attempt timing bounds",
  ],
  "missing completion": [
    { without: ["completedAt"] },
    "missing or inconsistent attempt timing bounds",
  ],
  "invalid start": [
    { startedAt: "invalid" },
    "missing or inconsistent attempt timing bounds",
  ],
  "invalid completion": [
    { completedAt: "invalid" },
    "missing or inconsistent attempt timing bounds",
  ],
  "reversed bounds": [
    { completedAt: "2026-11-10T06:59:59Z" },
    "missing or inconsistent attempt timing bounds",
  ],
  "starts before original ends": [
    { startedAt: "2026-11-10T06:01:44Z" },
    "missing or inconsistent attempt timing bounds",
  ],
  "starts when original ends": [
    { startedAt: "2026-11-10T06:01:45Z" },
    "missing or inconsistent attempt timing bounds",
  ],
} as const satisfies Record<string, readonly [RepeatChanges, string]>;

test("another revision remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["another revision"]));
test("another check remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["another check"]));
test("another context remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["another context"]));
test("unaccepted identity remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["unaccepted identity"]));
test("failed repeat remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["failed repeat"]));
test("cancelled repeat remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["cancelled repeat"]));
test("missing start remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["missing start"]));
test("missing completion remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["missing completion"]));
test("invalid start remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["invalid start"]));
test("invalid completion remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["invalid completion"]));
test("reversed bounds remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["reversed bounds"]));
test("starts before original ends remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["starts before original ends"]));
test("starts when original ends remains unverified with no verdict or resend after restart", () =>
  remainsUnverified(...mismatches["starts when original ends"]));

async function remainsIncomparable(
  condition: "partial proof" | "omitted original entry",
) {
  const tests = makeMe.aCiProofEntry
    .at("tests")
    .counting(3, "case")
    .inParts(1)
    .please();
  const integration = makeMe.aCiProofEntry
    .at("integration")
    .counting(2, "case")
    .inParts(1)
    .please();
  const scenario = await adapterRepeatEvidence({
    originalProof: [tests, integration],
  });
  await scenario.collect();
  expect(scenario.rebuildRequests).toHaveLength(1);
  scenario.setProof(
    scenario.accepted,
    condition === "partial proof"
      ? [
          makeMe.aCiProofEntry
            .at("tests")
            .counting(3, "case")
            .inParts(2, { missing: [2] })
            .please(),
          integration,
        ]
      : [tests],
  );
  scenario.setRepeat(106);
  await expectKeptVerdict(
    scenario,
    "Repeat measurement or comparable CI proof is incomplete",
  );
}

test("partial proof is not comparable even when remaining proof is complete", () =>
  remainsIncomparable("partial proof"));
test("omitted original entry is not comparable even when remaining proof is complete", () =>
  remainsIncomparable("omitted original entry"));

test("text1 is not distinct from numeric1 when the original disappears from discovery", async () => {
  const scenario = await adapterRepeatEvidence({
    originalAttemptId: 1,
    repeatIdentity: { runId: "pipeline/repeat", attemptId: "1" },
  });
  let started!: () => void;
  let release!: () => void;
  const submitting = new Promise<void>((resolve) => {
    started = resolve;
  });
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  scenario.answerRebuild(async () => {
    started();
    await held;
    return { result: "accepted", attempt: scenario.accepted };
  });
  const collection = scenario.collect();
  try {
    await Promise.race([submitting, collection]);
    expect(scenario.rebuildRequests[0]).toMatchObject({
      attempt: { attemptId: 1 },
    });
    scenario.omitOriginal();
    scenario.setRepeat(106);
  } finally {
    release();
    await collection;
  }
  await expectKeptVerdict(
    scenario,
    "does not identify a distinct repeat",
    true,
  );
  expect((await scenario.request())?.submission.attempt?.attemptId).toBe("1");
});

test("a distinct attempt under the same run with extra complete proof remains comparable", async () => {
  const scenario = await adapterRepeatEvidence({
    repeatIdentity: { runId: "pipeline/original", attemptId: "attempt:repeat" },
  });
  await scenario.collect();
  scenario.setProof(scenario.accepted, [
    makeMe.aCiProofEntry.at("tests").counting(3, "case").inParts(1).please(),
    makeMe.aCiProofEntry
      .at("integration")
      .counting(2, "case")
      .inParts(1)
      .please(),
  ]);
  scenario.setRepeat(98);
  for (let reading = 0; reading < 2; reading += 1) {
    await scenario.collect();
    const outcome = (await scenario.request())?.outcome;
    expect(outcome?.kind).toBe("recovered");
    expect(
      Date.parse(outcome?.repeat?.completedAt ?? "") -
        Date.parse(outcome?.repeat?.startedAt ?? ""),
    ).toBe(98_000);
    scenario.restartReader();
  }
  expect(scenario.rebuildRequests).toHaveLength(1);
});
