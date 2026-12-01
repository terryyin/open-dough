import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import type { LaunchHost } from "../../server/launchHosts.ts";
import { preContinuationAnswer } from "../../server/launchPreAcceptance.ts";
import { attemptRun } from "../../server/launchRun.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type { AgentLaunchRequest } from "../../src/agentLaunch.ts";

const source = makeMe.aPublishedSource.openDough.please();
const story = {
  source: source.id,
  identity: "SEED-052#recover",
  title: "Recover this story",
  host: "codex" as const,
  instruction: "Continue with the original input.",
};
const policy = {
  tracking: "one-shot",
  workspace: "isolated",
  landing: "review",
} as const;

test("only the interrupted attempt recovers its original conversation, once, without a second input", async () => {
  const checkout = mkdtempSync(
    path.join(tmpdir(), "dough-interrupted-attempt-"),
  );
  const owner = new LaunchAttemptOwner();
  onTestFinished(async () => {
    owner.close();
    try {
      await owner.drain();
    } finally {
      rmSync(checkout, { recursive: true, force: true });
    }
  });
  const request = makeMe.aLaunchRequest
    .refining(story)
    .withPolicy(policy)
    .please();
  const acceptedAt = new Date().toISOString();
  // Its worker died before the first input was confirmed.
  const attempt = makeMe.anAcceptedAttempt
    .requesting(request)
    .acceptedAt(acceptedAt)
    .workedBy({ pid: 2147483647, step: "launch", notedAt: acceptedAt })
    .please();
  const workspace = path.join(checkout, "kept-workspace");
  const pending = {
    state: "uncertain",
    instruction: story.instruction,
  } as const;
  const record = makeMe.aLaunchRecord
    .refining(story)
    .onStoryBranch({
      tracking: "one-shot",
      role: policy.workspace,
      landing: policy.landing,
      workspace,
      branch: "codex/story",
    })
    .inCodexSession({
      sessionId: "interrupted-thread",
      continuation: { workspace, endpoint: "unix:///saved-codex.sock" },
    })
    .withFirstInput(pending)
    .launchedAt(acceptedAt)
    .please();
  const machine = (await makeMe.aLaunchMachine)
    .withAttempts([attempt])
    .withRecords({ [source.id]: [record] })
    .checkingOut(checkout)
    .attachingIn(checkout)
    .please();
  const records = () => machine.attempts.keptRecords(source.id);
  const snapshot = async () =>
    structuredClone({
      records: await records(),
      attempts: await machine.attempts.keptAttempts(),
    });

  const confirmed = {
    ...pending,
    state: "confirmed",
    turnId: "original-turn",
  } as const;
  const atRecovery: Awaited<ReturnType<typeof snapshot>>[] = [];
  const recover = vi.fn<NonNullable<LaunchHost["recover"]>>(
    async (...[kept, , evidence]) => {
      atRecovery.push(await snapshot());
      await evidence.session(kept.session, confirmed);
      return {
        kind: "launched",
        session: kept.session,
        sessionState: { kind: "unknown" },
      };
    },
  );
  const launch = vi.fn<LaunchHost["launch"]>(() => {
    throw new Error("Unexpected new native launch.");
  });
  const progress = new StartProgress();
  const run = vi.fn<AttemptRun>((own, notes) =>
    attemptRun(source, own, {
      progress,
      notes,
      doneMarks: { reported: vi.fn() },
      native: () => ({ launch, recover }),
      machine,
    }),
  );
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());
  const before = vi.fn((id: string, kept: AgentLaunchRequest) =>
    preContinuationAnswer(source, id, kept, progress, refresh, machine),
  );
  const continuation = (project: string, id: string) =>
    owner.continueAttempt(
      project,
      id,
      (kept) => before(id, kept),
      run,
      machine,
    );
  const original = await snapshot();

  expect((await owner.attempts(machine)).attempts).toEqual([
    { ...attempt, running: false, owned: false },
  ]);
  for (const workflow of ["execution", "refinement"] as const) {
    const fresh = makeMe.aLaunchRequest
      .ofWorkflow(workflow, story)
      .withPolicy(policy)
      .please();
    expect(await owner.accept(fresh, run, undefined, machine)).toMatchObject({
      kind: "failed",
      reason: "already-starting",
      explanation: expect.stringContaining(
        "was interrupted and needs reconciliation",
      ) as unknown,
    });
  }
  const unknown = "00000000-0000-4000-8000-00000000aaaa";
  for (const [project, id] of [
    [source.id, unknown],
    ["doughnut", attempt.id],
  ] as const) {
    expect(await continuation(project, id)).toMatchObject({
      kind: "failed",
      reason: "refused",
    });
    expect(await owner.reconcile(project, id, machine)).toHaveProperty(
      "kind",
      "refused",
    );
  }
  // Unsettled, it is not noted reconciled either.
  expect(await owner.reconcile(source.id, attempt.id, machine)).toHaveProperty(
    "kind",
    "refused",
  );
  expect(await snapshot()).toEqual(original);
  expect(before).not.toHaveBeenCalled();
  expect(run).not.toHaveBeenCalled();

  expect(await continuation(source.id, attempt.id)).toMatchObject({
    kind: "accepted",
    attempt: { id: attempt.id, acceptedAt, request, owned: true },
  });
  await owner.drain();
  expect(before).toHaveBeenCalledExactlyOnceWith(attempt.id, request);
  // Native recovery received the saved conversation of the original attempt.
  expect(recover).toHaveBeenCalledOnce();
  expect(recover.mock.calls[0]?.[0]).toEqual(record);
  expect(atRecovery).toEqual([
    {
      records: [record],
      attempts: [
        expect.objectContaining({ id: attempt.id, acceptedAt, request }),
      ],
    },
  ]);
  expect(launch).not.toHaveBeenCalled();
  expect(await records()).toEqual([{ ...record, firstInput: confirmed }]);
  const outcome = {
    kind: "launched",
    session: { host: "codex", sessionId: record.session.sessionId },
  };
  expect(await machine.attempts.keptAttempts()).toMatchObject([
    { id: attempt.id, acceptedAt, request, outcome },
  ]);

  // Settled, it is no longer continued.
  expect(await continuation(source.id, attempt.id)).toMatchObject({
    kind: "failed",
    reason: "refused",
  });
  expect(run).toHaveBeenCalledOnce();

  // It is noted reconciled once; noting it again changes nothing.
  const noted = await owner.reconcile(source.id, attempt.id, machine);
  assert.equal(noted.kind, "reconciled");
  expect(noted.attempt).toMatchObject({ id: attempt.id, outcome });
  expect(noted.attempt.reconciledAt).toMatch(/\S/);
  const reconciled = await snapshot();
  expect(reconciled.attempts).toMatchObject([
    { id: attempt.id, reconciledAt: noted.attempt.reconciledAt },
  ]);
  vi.setSystemTime(new Date(Date.now() + 60_000));
  onTestFinished(() => {
    vi.useRealTimers();
  });
  expect(await owner.reconcile(source.id, attempt.id, machine)).toEqual(noted);
  expect(await snapshot()).toEqual(reconciled);
});
