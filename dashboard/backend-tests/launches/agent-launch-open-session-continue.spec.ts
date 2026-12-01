import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import {
  preContinuationAnswer,
  type LaunchMachine,
} from "../../server/launchPreAcceptance.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type {
  AgentLaunchRequest,
  LaunchRecord,
} from "../../src/agentLaunch.ts";
import type { LaunchAttemptRecord } from "../../src/launchOutcome.ts";

const source = makeMe.aPublishedSource.openDough.please();
const story = {
  source: source.id,
  identity: "SEED-052#open",
  title: "Open story",
};
const request = makeMe.aLaunchRequest.refining(story).please();

function continued(machine: LaunchMachine) {
  const owner = new LaunchAttemptOwner();
  const refresh = new ProjectRefresh();
  onTestFinished(async () => {
    owner.close();
    await owner.drain();
    await refresh.close();
  });
  const progress = new StartProgress();
  const before = vi.fn((id: string, request: AgentLaunchRequest) =>
    preContinuationAnswer(source, id, request, progress, refresh, machine),
  );
  const run = vi.fn<AttemptRun>(() => {
    throw new Error("Unexpected launch dispatch.");
  });
  return {
    machine,
    before,
    run,
    continueAttempt: (id: string) =>
      owner.continueAttempt(
        source.id,
        id,
        (request) => before(id, request),
        run,
        machine,
      ),
  };
}

async function composed(
  attempts: LaunchAttemptRecord[],
  records: Record<string, readonly LaunchRecord[]>,
  checkout?: string,
) {
  const builder = (await makeMe.aLaunchMachine)
    .withAttempts(attempts)
    .withRecords(records);
  return continued(
    (checkout === undefined ? builder : builder.checkingOut(checkout)).please(),
  );
}

async function recordText(machine: LaunchMachine) {
  return JSON.stringify(
    Object.fromEntries((await machine.readableRecordsByProject()) ?? []),
  );
}

test("refuses Continue for a different workflow's open session of the same story", async () => {
  const checkout = mkdtempSync(path.join(tmpdir(), "dough-open-continue-"));
  onTestFinished(() => {
    rmSync(checkout, { recursive: true, force: true });
  });
  const when = new Date();
  const attempt = makeMe.anAcceptedAttempt
    .requesting(request)
    .acceptedAt(when.toISOString())
    .ended({
      kind: "uncertain",
      reason: "timed-out",
      explanation: "The launch wait expired.",
    })
    .settledAt(when.toISOString())
    .please();
  const open = makeMe.aLaunchRecord
    .executing(story)
    .launchedAt(new Date(when.getTime() + 1).toISOString())
    .please();
  const records = { [source.id]: [open] };
  const boundary = await composed([attempt], records, checkout);
  const before = JSON.stringify(await boundary.machine.attempts.keptAttempts());

  expect(await boundary.continueAttempt(attempt.id)).toMatchObject({
    kind: "failed",
    reason: "session-open",
  });
  expect(boundary.before).toHaveBeenCalledExactlyOnceWith(attempt.id, request);
  expect(boundary.run).not.toHaveBeenCalled();
  expect(JSON.stringify(await boundary.machine.attempts.keptAttempts())).toBe(
    before,
  );
  expect(await recordText(boundary.machine)).toBe(JSON.stringify(records));
});

test.each([
  {
    state: "interrupted",
    arrange: (attempt: typeof makeMe.anAcceptedAttempt, at: string) =>
      attempt
        .workedBy({ pid: 2147483647, step: "launch", notedAt: at })
        .slowSince(at),
  },
  {
    state: "launched with publication unknown",
    arrange: (
      attempt: typeof makeMe.anAcceptedAttempt,
      at: string,
      session: LaunchRecord["session"],
    ) => attempt.launched(session).settledAt(at),
  },
])(
  "Continue settles its own confirmed session when $state without dispatch",
  async ({ arrange }) => {
    const when = new Date();
    const record = makeMe.aLaunchRecord
      .refining(story)
      .launchedAt(new Date(when.getTime() + 1).toISOString())
      .withFirstInput({ state: "confirmed" })
      .please();
    const at = when.toISOString();
    const attempt = arrange(
      makeMe.anAcceptedAttempt
        .requesting(request)
        .acceptedAt(at)
        .publicationUnknown(),
      at,
      record.session,
    ).please();
    const records = { [source.id]: [record] };
    const boundary = await composed([attempt], records);
    const outcome = {
      kind: "launched",
      session: {
        host: record.session.host,
        sessionId: record.session.sessionId,
      },
    };

    expect(await boundary.continueAttempt(attempt.id)).toMatchObject({
      kind: "accepted",
      attempt: {
        id: attempt.id,
        request,
        outcome,
        owned: false,
        running: false,
      },
    });
    const [settled] = (await boundary.machine.attempts.keptAttempts()) ?? [];
    expect(settled).toMatchObject({
      id: attempt.id,
      acceptedAt: attempt.acceptedAt,
      outcome,
    });
    expect(settled?.settledAt).toMatch(/\S/);
    expect(settled?.worker).toBeUndefined();
    expect(settled?.slowSince).toBeUndefined();
    expect(boundary.before).not.toHaveBeenCalled();
    expect(boundary.run).not.toHaveBeenCalled();
    expect(await recordText(boundary.machine)).toBe(JSON.stringify(records));
  },
);
