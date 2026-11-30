import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { LaunchVerifier } from "../../server/launchAttemptVerification.ts";

test("rechecking a settled uncertain Claude start keeps its verified outcome on the same attempt", async () => {
  const attempt = makeMe.anAcceptedAttempt
    .executing({ identity: "SEED-1#story", title: "Story", host: "claude" })
    .published("a".repeat(40))
    .ended({
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: "The session may have started.",
    })
    .settledAt("2026-01-01T00:01:00.000Z")
    .please();
  const machine = (await makeMe.aLaunchMachine)
    .withAttempts([attempt])
    .please();
  const outcome = {
    kind: "launched",
    session: { host: "claude", sessionId: "verified-session" },
  } as const;
  const verify = vi.fn<LaunchVerifier>().mockResolvedValue(outcome);
  const owner = new LaunchAttemptOwner();

  const answer = await owner.verify(
    attempt.request.source,
    attempt.id,
    verify,
    machine,
  );

  expect(verify).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      id: attempt.id,
      request: attempt.request,
      publication: attempt.publication,
    }) as unknown,
  );
  expect(answer).toMatchObject({
    kind: "settled",
    attempt: { id: attempt.id, outcome },
  });
  expect(await machine.attempts.keptAttempts()).toMatchObject([
    { id: attempt.id, outcome },
  ]);
});
