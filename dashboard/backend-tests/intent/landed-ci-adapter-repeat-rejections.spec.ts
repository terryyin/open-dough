import { writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { requestCommandRebuild } from "../../../Distribution/src/skills/dough-execute-plan/scripts/ci-command-attempt.mjs";
import {
  adapterFixtureProgram,
  type Answers,
} from "../../test-support/intentCiAdapterFixture.ts";
import { adapterRepeatEvidence } from "./landedCiAdapterRepeatEvidence.ts";

type Scenario = Awaited<ReturnType<typeof adapterRepeatEvidence>>;
type RebuildAnswer = Parameters<Scenario["answerRebuild"]>[0];
type NativeReply = Pick<
  Answers,
  "rebuild" | "rebuildStderr" | "rebuildHeld" | "rebuildStdout"
>;

async function expectUnattributed(scenario: Scenario, explanation: string) {
  const { cards, request } = await scenario.read();
  expect(cards).toHaveLength(1);
  expect(cards[0]).toMatchObject({ kind: "unverified" });
  expect(cards[0]?.explanation ?? "").toContain(explanation);
  expect(cards[0]?.explanation).toContain("will not be resent");
  expect(cards[0]?.repeatMs).toBeUndefined();
  expect(request?.outcome.observed).toBeUndefined();
  expect(request?.outcome.repeat).toBeUndefined();
  expect(scenario.rebuildRequests).toHaveLength(1);
}

async function remainsSpent(
  answer: RebuildAnswer | NativeReply,
  explanation: string,
  submission: "refused" | "uncertain",
) {
  const scenario = await adapterRepeatEvidence();
  if (typeof answer === "function") {
    scenario.answerRebuild(answer);
  } else {
    const adapter = path.join(scenario.repository, "rebuild-fixture.mjs");
    writeFileSync(adapter, adapterFixtureProgram);
    writeFileSync(
      path.join(scenario.repository, "adapter-answers.json"),
      JSON.stringify(answer),
    );
    scenario.configure(true, [process.execPath, adapter]);
    scenario.answerRebuild((command, check, attempt, options) =>
      requestCommandRebuild(
        command,
        check,
        attempt,
        answer.rebuildHeld ? { ...options, timeoutMs: 1000 } : options,
      ),
    );
  }
  await scenario.collect();
  expect((await scenario.request())?.submission.kind).toBe(submission);
  await expectUnattributed(scenario, explanation);
  scenario.setRepeat(106);
  for (let reading = 0; reading < 2; reading += 1) {
    await scenario.collect();
    await expectUnattributed(scenario, explanation);
    scenario.restartReader();
  }
  await scenario.collect();
  expect(scenario.rebuildRequests).toHaveLength(1);
  expect(scenario.githubRepeat).not.toHaveBeenCalled();
}

test("refused leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    () =>
      Promise.resolve({
        result: "refused",
        reason: "CI is not admitting work",
      }),
    "CI repeat request refused: CI is not admitting work",
    "refused",
  ));
test("already queued leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    () =>
      Promise.resolve({ result: "refused", reason: "Revision already queued" }),
    "CI repeat request refused: Revision already queued",
    "refused",
  ));
test("already running leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    () =>
      Promise.resolve({
        result: "refused",
        reason: "Revision already running",
      }),
    "CI repeat request refused: Revision already running",
    "refused",
  ));
test("explicitly uncertain leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    () =>
      Promise.resolve({
        result: "uncertain",
        reason: "Admission response was lost",
      }),
    "Request acceptance is uncertain: Admission response was lost",
    "uncertain",
  ));
test("nonzero exit leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    { rebuildStderr: "Admission connection failed" },
    "Request acceptance is uncertain",
    "uncertain",
  ));
test("timeout leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    { rebuildHeld: true },
    "Request acceptance is uncertain",
    "uncertain",
  ));
test("oversized output leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    {
      rebuildStdout: JSON.stringify({
        result: "uncertain",
        reason: "x".repeat(65536),
      }),
    },
    "Request acceptance is uncertain",
    "uncertain",
  ));
test("malformed JSON leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    { rebuildStdout: "{broken" },
    "Request acceptance is uncertain: CI adapter returned invalid JSON",
    "uncertain",
  ));
test("invalid answer shape leaves one spent request and never attributes later CI after restart", () =>
  remainsSpent(
    { rebuild: { accepted: true } },
    "Request acceptance is uncertain: CI rebuild must return",
    "uncertain",
  ));

test("interruption retains intent and never resends or attributes a later attempt", async () => {
  const scenario = await adapterRepeatEvidence({ rebuild: false });
  expect(
    Object.values(scenario.history.builds).some(
      (build) =>
        build.revision === scenario.original.sha &&
        build.proof?.kind === "summary",
    ),
  ).toBe(true);
  scenario.configure(true);
  const controller = new AbortController();
  let started!: () => void;
  const submitting = new Promise<void>((resolve) => {
    started = resolve;
  });
  scenario.answerRebuild(
    (...[, , , { signal }]) =>
      new Promise((resolve) => {
        signal.addEventListener(
          "abort",
          () => {
            resolve({ result: "uncertain", reason: "Stopped during rebuild" });
          },
          { once: true },
        );
        started();
      }),
  );
  const collection = scenario.collect(controller.signal);
  try {
    await Promise.race([submitting, collection]);
    expect(scenario.rebuildRequests).toHaveLength(1);
    expect((await scenario.request())?.submission.kind).toBe("intent");
  } finally {
    controller.abort();
    await collection;
  }
  expect((await scenario.request())?.submission.kind).toBe("intent");
  scenario.setRepeat(106);
  scenario.restartReader();
  for (let reading = 0; reading < 2; reading += 1) {
    await scenario.collect();
    await expectUnattributed(
      scenario,
      "acceptance is unverified and will not be resent",
    );
  }
  await scenario.collect();
  expect(scenario.rebuildRequests).toHaveLength(1);
  expect(scenario.githubRepeat).not.toHaveBeenCalled();
});
