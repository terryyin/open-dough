import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { ciConfiguration } from "../../server/baseCiJudgment.ts";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import {
  configuredRepeatProvider,
  retainedRepeatProvider,
} from "../../server/ciFollowUpProvider.ts";
import { performIntentCiHistoryRead } from "../../server/intentCiHistoryRead.ts";
import { collectProjectCiFollowUps } from "../../server/landedCiFollowUpPass.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { recordRepeatReceipt } from "./landedCiRepeatReceipt.ts";
import { readRepeatLedger, source } from "./landedCiRepeatTestData.ts";
import { adapterRepeatEvidence } from "./landedCiAdapterRepeatEvidence.ts";

async function reportsFinishedRepeat(
  seconds: number,
  kind: "slow" | "recovered",
  explanation: string,
) {
  const published = await recordRepeatReceipt();
  const scenario = await adapterRepeatEvidence({ published });
  const cards = async () =>
    (
      await followUpAnswer(
        source,
        await readRepeatLedger(scenario.home),
        caseRefresh(),
        new AbortController().signal,
      )
    ).cards;
  if (seconds === 106) {
    await git(
      published.workspace,
      "commit",
      "--allow-empty",
      "-m",
      "Advance after Done",
    );
    await git(
      published.workspace,
      "push",
      "--quiet",
      "origin",
      "HEAD:refs/heads/main",
    );
    expect(await git(published.workspace, "rev-parse", "HEAD")).not.toBe(
      scenario.original.sha,
    );
  }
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
  const original = scenario.original;
  const collection = scenario.collect();
  try {
    await Promise.race([submitting, collection]);
    expect(scenario.rebuildRequests).toEqual([
      {
        operation: "rebuild",
        check: { repo: "terryyin/open-dough", branch: "main" },
        attempt: {
          runId: original.runId,
          attemptId: original.attemptId,
          sha: original.sha,
        },
      },
    ]);
    expect((await scenario.request())?.submission.kind).toBe("intent");
    scenario.setRepeat();
  } finally {
    release();
    await collection;
  }
  await scenario.collect();
  expect(await cards()).toMatchObject([
    { kind: "progress", explanation: "CI rerun in progress" },
  ]);
  scenario.setRepeat(seconds);
  await scenario.collect();
  expect(await cards()).toMatchObject([
    {
      kind,
      explanation,
      originalMs: 105000,
      repeatMs: seconds * 1000,
      averageMs: 100000,
    },
  ]);
  expect(scenario.rebuildRequests).toHaveLength(1);
  expect(
    scenario.proof.mock.calls.map(([, , attempt]) => attempt),
  ).toContainEqual(scenario.accepted);
  expect((await scenario.request())?.provider).toBe("adapter");
}

test("a custom105-second landing requests one exact rebuild, progresses, then106 seconds reads slow", () =>
  reportsFinishedRepeat(106, "slow", "Possible CI slowdown"));
test("a custom105-second landing requests one exact rebuild, progresses, then98 seconds reads recovered", () =>
  reportsFinishedRepeat(98, "recovered", "CI timing returned to range"));

test("an adapter-only project finishes collection with its readings and no repeat", async () => {
  const scenario = await adapterRepeatEvidence({
    rebuild: false,
    published: await recordRepeatReceipt(),
  });
  expect(
    await performIntentCiHistoryRead(source, undefined, {
      home: scenario.home,
    }),
  ).toMatchObject({
    answer: { reference: { selected: { ms: 105000 }, sampleCount: 5 } },
  });
  const { original, history, landing, repository, home } = scenario;
  const retained = Object.values(history.builds).find(
    (build) => build.revision === original.sha,
  );
  if (retained?.proof?.kind !== "summary")
    throw new Error("Collected original proof missing");
  const earlier = makeMe.aLandedCiHistory.inTrunkOrder([
    ...(history.trunkOrder ?? []),
  ]);
  for (const [receipt, observed] of Object.entries(history.landings)) {
    if (observed.observed.kind !== "build")
      throw new Error("Expected collected build");
    const key = observed.observed.build;
    const build = history.builds[key];
    if (build === undefined) throw new Error("Missing collected build");
    const recorded = makeMe.aLaunchLanding
      .comparing({ base: landing.base, revision: observed.revision })
      .capturedFrom({
        repository: landing.repository,
        ...(observed.identity === undefined
          ? {}
          : { identity: observed.identity }),
      })
      .deliveredAs({ delivery: landing.delivery, receipt })
      .receivedAt(observed.receivedAt)
      .please();
    if (build.revision !== original.sha) {
      earlier.recording(recorded, key, build);
      continue;
    }
    earlier.recording(
      recorded,
      "run/71/1",
      makeMe.aKeptBuild
        .with({
          revision: original.sha,
          state: "pass",
          runId: 71,
          runAttempt: 1,
          startedAt: original.startedAt,
          completedAt: original.completedAt,
          proof: makeMe.aCiProof
            .summaryFor(
              { runId: 71, runAttempt: 1, revision: original.sha },
              retained.proof.summary.entries,
              source.repository,
            )
            .please(),
        })
        .please(),
    );
  }
  const before = await readRepeatLedger(home);
  await collectCiFollowUps({
    source,
    home,
    history: earlier.please(),
    signal: new AbortController().signal,
    configuredProvider: () =>
      configuredRepeatProvider(source, ciConfiguration(repository)),
    retainedProvider: (request) => retainedRepeatProvider(source, request),
    matchesStoryCompletion: () => Promise.resolve(true),
  });
  expect(await readRepeatLedger(home)).toEqual(before);
  expect(scenario.rebuildRequests).toEqual([]);
});

test("development follow-up collection with a declared trigger never starts custom CI", async () => {
  const scenario = await adapterRepeatEvidence({
    rebuild: false,
    published: await recordRepeatReceipt(),
  });
  expect(
    await performIntentCiHistoryRead(source, undefined, {
      home: scenario.home,
    }),
  ).toMatchObject({
    answer: { reference: { selected: { ms: 105000 }, sampleCount: 5 } },
  });
  const calls = path.join(scenario.repository, "adapter-called");
  const command = path.join(scenario.repository, "adapter.mjs");
  writeFileSync(
    command,
    "import { writeFileSync } from 'node:fs'; writeFileSync('adapter-called', ''); process.stdout.write(JSON.stringify({ attempts: [] }));",
  );
  scenario.configure(true, [process.execPath, command]);
  await collectProjectCiFollowUps(
    source,
    scenario.history,
    new AbortController().signal,
  );
  expect(existsSync(calls)).toBe(false);
  expect(await scenario.request()).toBeUndefined();
});
