// One backlog reorder conflict has one task: asked again, at once or for
// another host, it answers the attempt that has the task, continues one whose
// publication is unknown, and starts anew only when nothing was published.
import assert from "node:assert/strict";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { acceptLaunchRequest } from "../../server/agentLaunchAccept.ts";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import type { Acceptance, LaunchAttemptRecord } from "../../src/agentLaunch.ts";

const admitted = () =>
  admittedLaunchRequest(
    makeMe.aLaunchRequest.adHoc().resolvingReorderConflict().please(),
  );
const reordered = () =>
  admittedLaunchRequest(
    makeMe.aLaunchRequest
      .adHoc()
      .resolvingReorderConflict({
        identities: ["SEED-001#first", "SEED-002#second"],
      })
      .please(),
  );

const refused = {
  kind: "failed",
  reason: "refused",
  explanation: "Refused.",
} as const;

// Asks this machine for the conflict as the launch endpoint does. A run stays
// live until the case ends.
async function conflictMachine(
  retained: LaunchAttemptRecord[] | "unreadable" = [],
) {
  const kind = (await makeMe.aLaunchMachine).checkingOut(import.meta.dirname);
  const machine = (
    retained === "unreadable"
      ? kind.withUnreadableAttempts()
      : kind.withAttempts(retained)
  ).please();
  const owner = new LaunchAttemptOwner();
  const refresh = new ProjectRefresh();
  let settle = () => {};
  const live = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const run = vi.fn<AttemptRun>(async () => {
    await live;
    return refused;
  });
  const continued = vi.fn((id: string) =>
    Promise.resolve<Acceptance>({
      kind: "failed",
      reason: "refused",
      explanation: `Continued ${id}.`,
    }),
  );
  onTestFinished(async () => {
    settle();
    await owner.drain();
    owner.close();
    await refresh.close();
  });
  const ask = (request = admitted()) =>
    acceptLaunchRequest(
      owner,
      makeMe.aPublishedSource.openDough.please(),
      request,
      run,
      continued,
      refresh,
      undefined,
      machine,
    );
  const kept = async () =>
    ((await machine.attempts.keptAttempts()) ?? []).map(({ id }) => id);
  return { ask, continued, kept, run };
}

const onCodex = () =>
  admittedLaunchRequest(
    makeMe.aLaunchRequest
      .adHoc({ host: "codex" })
      .resolvingReorderConflict()
      .requestingModel("gpt-5")
      .please(),
  );
const eitherHost = [
  ["the same host", admitted],
  ["another host", onCodex],
] as const;
const earlier = () => makeMe.anAcceptedAttempt.requesting(admitted());
const settledAt = "2026-01-01T00:01:00.000Z";
const publishedTask = () =>
  earlier().published("3c".repeat(20), "SEED-900#ad-hoc-work");

for (const [when, again] of [
  ["asked again", admitted],
  ["asked again for another host and model", onCodex],
] as const) {
  test(`a live conflict ${when} answers the same attempt`, async () => {
    const { ask, kept, run } = await conflictMachine();
    const first = await ask();
    assert(first.kind === "accepted");

    expect(await ask(again())).toMatchObject({
      kind: "accepted",
      attempt: { id: first.attempt.id, running: true },
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(await kept()).toEqual([first.attempt.id]);
  });
}

test("two requests for one conflict at once, for different hosts, answer one attempt", async () => {
  const { ask, kept, run } = await conflictMachine();

  const [one, other] = await Promise.all([ask(), ask(onCodex())]);

  assert(one.kind === "accepted" && other.kind === "accepted");
  expect(other.attempt.id).toBe(one.attempt.id);
  expect(run).toHaveBeenCalledTimes(1);
  expect(await kept()).toEqual([one.attempt.id]);
});

for (const [outcome, attempt] of [
  [
    "launched its session",
    publishedTask().launched({ host: "claude", sessionId: "resolver" }),
  ],
  ["started no session", publishedTask().ended(refused)],
  [
    "kept its session start",
    publishedTask().ended({ ...refused, sessionStartKept: true }),
  ],
  [
    "completed",
    publishedTask()
      .launched({ host: "claude", sessionId: "resolver" })
      .reported("completed", settledAt),
  ],
] as const) {
  for (const [host, again] of eitherHost) {
    test(`a published task that ${outcome} answers its conflict asked again for ${host}`, async () => {
      const retained = attempt.settledAt(settledAt).please();
      const { ask, continued, kept, run } = await conflictMachine([retained]);

      expect(await ask(again())).toMatchObject({
        kind: "accepted",
        attempt: { id: retained.id, publication: retained.publication },
      });
      expect(run).not.toHaveBeenCalled();
      expect(continued).not.toHaveBeenCalled();
      expect(await kept()).toEqual([retained.id]);
    });
  }
}

for (const [host, again] of eitherHost) {
  test(`an unknown publication is continued when its conflict is asked again for ${host}`, async () => {
    const retained = earlier()
      .publicationUnknown()
      .ended(refused)
      .settledAt(settledAt)
      .please();
    const { ask, continued, kept, run } = await conflictMachine([retained]);

    expect(await ask(again())).toMatchObject({
      explanation: `Continued ${retained.id}.`,
    });
    expect(continued).toHaveBeenCalledExactlyOnceWith(retained.id);
    expect(run).not.toHaveBeenCalled();
    expect(await kept()).toEqual([retained.id]);
  });
}

test("a conflict whose start published nothing is accepted anew", async () => {
  const retained = earlier().ended(refused).settledAt(settledAt).please();
  const { ask, continued, kept, run } = await conflictMachine([retained]);

  const again = await ask();

  assert(again.kind === "accepted");
  expect(again.attempt.id).not.toBe(retained.id);
  expect(run).toHaveBeenCalledTimes(1);
  expect(continued).not.toHaveBeenCalled();
  expect(await kept()).toEqual([retained.id, again.attempt.id]);
});

test("a published conflict of another project or another order holds nothing", async () => {
  const elsewhere = publishedTask()
    .requesting({ ...admitted(), source: "pygardon" })
    .ended(refused)
    .settledAt(settledAt)
    .please();
  const otherOrder = publishedTask()
    .withId()
    .requesting(reordered())
    .ended(refused)
    .settledAt(settledAt)
    .please();
  const { ask, run } = await conflictMachine([elsewhere, otherOrder]);

  expect(await ask()).toMatchObject({ kind: "accepted" });
  expect(run).toHaveBeenCalledTimes(1);
});

test("unreadable attempts start nothing for a conflict", async () => {
  const { ask, run } = await conflictMachine("unreadable");

  expect(await ask()).toMatchObject({ kind: "failed", reason: "unrecorded" });
  expect(run).not.toHaveBeenCalled();
});
