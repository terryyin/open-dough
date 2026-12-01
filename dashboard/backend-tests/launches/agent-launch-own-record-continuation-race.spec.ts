import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { attemptWorker } from "../../server/launchAttemptWorker.ts";
import { preContinuationAnswer } from "../../server/launchPreAcceptance.ts";
import {
  acquireWriteLock,
  releaseWriteLock,
} from "../../server/machineJsonLock.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type { AgentLaunchRequest } from "../../src/agentLaunch.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import {
  continued,
  ownRecordAfter,
  waitForBlockedWrite,
} from "./continuationRaceFixture.ts";

const blocked = vi.hoisted(() => {
  return {
    write: undefined as { lock: string; reached: () => void } | undefined,
  };
});

vi.mock(import("node:fs"), async (original) => {
  const fs = await original();
  return {
    ...fs,
    mkdirSync: (directory, options) => {
      try {
        return fs.mkdirSync(directory, options);
      } catch (error) {
        if (
          typeof directory === "string" &&
          blocked.write?.lock === directory &&
          (error as NodeJS.ErrnoException).code === "EEXIST"
        )
          blocked.write.reached();
        throw error;
      }
    },
  };
});

const source = makeMe.aPublishedSource.openDough.please();
const story = {
  source: source.id,
  identity: "SEED-052#open",
  title: "Open story",
};
const request = makeMe.aLaunchRequest.refining(story).please();

test.each([
  {
    state: "running",
    newer: (attempt: typeof makeMe.anAcceptedAttempt) =>
      attempt.workedBy(attemptWorker("launch")).please(),
    kind: "uncertain",
    reason: "unconfirmed",
  },
  {
    state: "settled",
    newer: (attempt: typeof makeMe.anAcceptedAttempt) =>
      attempt
        .ended({
          kind: "failed",
          reason: "not-listed",
          explanation: "No native session was listed.",
        })
        .settledAt(new Date().toISOString())
        .please(),
    kind: "failed",
    reason: "refused",
  },
])(
  "Continue preserves a newer $state attempt written under the lock",
  async ({ newer, kind, reason }) => {
    const builder = makeMe.anAcceptedAttempt
      .requesting(request)
      .acceptedAt(new Date().toISOString());
    const kept = builder.please();
    const attempts = [kept];
    const records = { [source.id]: [ownRecordAfter(story, kept.acceptedAt)] };
    const snapshot = JSON.stringify(records);
    const { owner, machine, lock, run } = await continued(
      () => {
        blocked.write = undefined;
      },
      attempts,
      records,
    );
    const before = vi.fn(() => {
      throw new Error("Unexpected pre-acceptance for newer evidence.");
    });

    await acquireWriteLock(lock);
    const pending = owner.continueAttempt(
      source.id,
      kept.id,
      before,
      run,
      machine,
    );
    const replaced = newer(builder);
    try {
      await waitForBlockedWrite((reached) => {
        blocked.write = { lock, reached };
      }, pending);
      attempts.splice(0, attempts.length, replaced);
    } finally {
      releaseWriteLock(lock);
      await pending;
    }

    expect(await pending).toMatchObject({ kind, reason });
    expect(await machine.attempts.keptAttempts()).toEqual([replaced]);
    expect(
      JSON.stringify(
        Object.fromEntries((await machine.readableRecordsByProject()) ?? []),
      ),
    ).toBe(snapshot);
    expect(before).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  },
);

test("Continue sees its own confirmed record that arrived after pre-acceptance", async () => {
  const attempt = makeMe.anAcceptedAttempt
    .requesting(request)
    .acceptedAt(new Date().toISOString())
    .please();
  const records: Record<string, LaunchRecord[]> = { [source.id]: [] };
  const { owner, machine, lock, run } = await continued(
    () => {
      blocked.write = undefined;
    },
    [attempt],
    records,
    true,
  );
  const record = ownRecordAfter(story, attempt.acceptedAt);
  let reachedPreAcceptance = () => {};
  const preAccepted = new Promise<void>((resolve) => {
    reachedPreAcceptance = resolve;
  });
  const writer = { locked: false };
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());
  const before = vi.fn(async (kept: AgentLaunchRequest) => {
    const answer = await preContinuationAnswer(
      source,
      attempt.id,
      kept,
      new StartProgress(),
      refresh,
      machine,
    );
    await acquireWriteLock(lock);
    writer.locked = true;
    reachedPreAcceptance();
    return answer;
  });
  const pending = owner.continueAttempt(
    source.id,
    attempt.id,
    before,
    run,
    machine,
  );
  try {
    await Promise.race([
      preAccepted,
      pending.then(() => {
        throw new Error("Continue skipped pre-acceptance.");
      }),
    ]);
    await waitForBlockedWrite((reached) => {
      blocked.write = { lock, reached };
    }, pending);
    records[source.id] = [record];
  } finally {
    if (writer.locked) releaseWriteLock(lock);
    await pending;
  }

  const outcome = {
    kind: "launched",
    session: { host: record.session.host, sessionId: record.session.sessionId },
  };
  expect(await pending).toMatchObject({
    kind: "accepted",
    attempt: {
      id: attempt.id,
      acceptedAt: attempt.acceptedAt,
      outcome,
      running: false,
    },
  });
  const [settled] = (await machine.attempts.keptAttempts()) ?? [];
  expect(settled).toMatchObject({
    id: attempt.id,
    acceptedAt: attempt.acceptedAt,
    outcome,
  });
  expect(before).toHaveBeenCalledWith(request);
  expect(run).not.toHaveBeenCalled();
});

test("Continue refuses unreadable records, preserving both stores without dispatch", async () => {
  const attempt = makeMe.anAcceptedAttempt.requesting(request).please();
  const document = { text: "{ unreadable launch records" };
  const { owner, run } = await continued(() => {
    blocked.write = undefined;
  }, []);
  const machine = (await makeMe.aLaunchMachine)
    .withAttempts([attempt])
    .withRecordDocument(document)
    .please();
  const initial = JSON.stringify(await machine.attempts.keptAttempts());
  const before = vi.fn(() => {
    throw new Error("Unexpected pre-acceptance with unreadable records.");
  });

  expect(
    await owner.continueAttempt(source.id, attempt.id, before, run, machine),
  ).toMatchObject({
    kind: "failed",
    reason: "unrecorded",
  });
  expect(JSON.stringify(await machine.attempts.keptAttempts())).toBe(initial);
  expect(document.text).toBe("{ unreadable launch records");
  expect(await machine.readableRecordsByProject()).toBeUndefined();
  expect(before).not.toHaveBeenCalled();
  expect(run).not.toHaveBeenCalled();
});
