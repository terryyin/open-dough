import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { onTestFinished, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import type { Acceptance } from "../../src/agentLaunch.ts";
import type { LaunchAttemptRecord } from "../../src/launchOutcome.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";

type Story = { source: string; identity: string; title: string };

export async function continued(
  clearBlockedWrite: () => void,
  attempts: LaunchAttemptRecord[],
  records: Record<string, LaunchRecord[]> = {},
  checkout = false,
) {
  const folder = mkdtempSync(path.join(tmpdir(), "dough-continuation-race-"));
  const lock = path.join(folder, "attempt.lock");
  onTestFinished(() => {
    clearBlockedWrite();
    rmSync(folder, { recursive: true, force: true });
  });
  const owner = new LaunchAttemptOwner();
  onTestFinished(async () => {
    owner.close();
    await owner.drain();
  });
  const builder = (await makeMe.aLaunchMachine)
    .withAttempts(attempts)
    .withRecords(records)
    .contendingAt(lock);
  const machine = (checkout ? builder.checkingOut(folder) : builder).please();
  const run = vi.fn<AttemptRun>(() => {
    throw new Error("Unexpected launch dispatch.");
  });
  return { owner, machine, lock, run };
}

export function waitForBlockedWrite(
  arm: (reached: () => void) => void,
  pending: Promise<Acceptance>,
) {
  const arrived = new Promise<void>((resolve) => {
    arm(resolve);
  });
  return Promise.race([
    arrived,
    pending.then(() => {
      throw new Error(
        "Continue answered before contending for the write lock.",
      );
    }),
  ]);
}

export function ownRecordAfter(story: Story, acceptedAt: string) {
  return makeMe.aLaunchRecord
    .refining(story)
    .launchedAt(new Date(Date.parse(acceptedAt) + 1).toISOString())
    .withFirstInput({ state: "confirmed" })
    .please();
}
