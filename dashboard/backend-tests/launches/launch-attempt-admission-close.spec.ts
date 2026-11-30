import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";

test("closing during admission keeps the exact attempt for recovery without running it", async () => {
  const request = makeMe.aLaunchRequest
    .adHoc({ instruction: "Keep this launch request for recovery." })
    .please();
  const run = vi.fn<AttemptRun>(() =>
    Promise.resolve({
      kind: "failed",
      reason: "refused",
      explanation: "Unexpected launch effect.",
    }),
  );
  const owner = new LaunchAttemptOwner();
  let reachKeep!: () => void;
  const keepReached = new Promise<void>((resolve) => {
    reachKeep = resolve;
  });
  let releaseKeep!: () => void;
  const keepReleased = new Promise<void>((resolve) => {
    releaseKeep = resolve;
  });
  const folder = mkdtempSync(path.join(tmpdir(), "dough-admission-close-"));
  const machine = (await makeMe.aLaunchMachine)
    .attachingIn(folder)
    .holdingKeeps({ reach: reachKeep, released: keepReleased })
    .please();

  const acceptance = owner.accept(request, run, undefined, machine);
  try {
    await Promise.race([
      keepReached,
      acceptance.then(() => {
        throw new Error("Admission returned before the attempt was kept.");
      }),
    ]);
    owner.close();
    releaseKeep();

    const refusal = await acceptance;
    assert.strictEqual(refusal.kind, "failed");
    expect(refusal.reason).toBe("refused");
    expect(refusal.explanation).toContain("nothing was started or launched");
    expect(run).not.toHaveBeenCalled();
    const attempts = await machine.attempts.keptAttempts();
    expect(attempts).toHaveLength(1);
    expect(attempts?.[0]?.id).toMatch(/\S/);
    expect(attempts?.[0]?.request).toEqual(request);
    expect(attempts?.[0]?.outcome).toBeUndefined();
  } finally {
    owner.close();
    releaseKeep();
    try {
      await acceptance.catch(() => undefined);
      await owner.drain();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }
});
