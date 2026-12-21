// The pass that deletes merged cloud branches (../../server/mergedCloudBranches.ts)
// beside what else runs: the reads it follows, a failure, the server's close
// and other writers of the launch record.
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import {
  replaceKeptSession,
  updateRecord,
} from "../../server/launchRecordChanges.ts";
import { replaceRecords } from "../../server/launchRecordDocument.ts";
import { keptRecords } from "../../server/launchRecordStore.ts";
import {
  branch,
  cloudLaunch,
  earlierLaunch,
  finished,
  finishedMachine,
  machineWith,
} from "./mergedCloudBranchCase.ts";

test("one pass runs while its own check verifies trunk", async () => {
  const machine = await finishedMachine();
  const demanded = vi.spyOn(machine.refresh.trunks, "demand");
  await machine.read();
  // The read's own demand, then the pass's.
  expect(demanded.mock.calls.map(([, , , how]) => how)).toEqual([
    undefined,
    { fresh: true, required: [branch] },
  ]);
});

test("an unreadable history deletes nothing, is reported, and does not fail the read or the other launch", async () => {
  const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  onTestFinished(() => {
    warned.mockRestore();
  });
  const machine = await machineWith(finished, ({ base }) => [
    cloudLaunch("1".repeat(40), earlierLaunch).please(),
    cloudLaunch(base).please(),
  ]);

  await expect(machine.read()).resolves.toMatchObject({ kind: "verified" });

  expect(warned).toHaveBeenCalledTimes(1);
  await expect(machine.settled()).resolves.toEqual([undefined, true]);
  expect(machine.head(branch)).toBe("");

  // It rests like a kept branch, so the next check does not report it again.
  await machine.read();
  expect(warned).toHaveBeenCalledTimes(1);
});

test("an unreachable origin records nothing, and the next check deletes the branch", async () => {
  const machine = await finishedMachine();
  await replaceRecords(() => ({}));
  await machine.read();
  await machine.keep();
  const away = `${machine.origin}.away`;
  renameSync(machine.origin, away);

  machine.refresh.mergedCloudBranches.trunkVerified(
    machine.source,
    machine.revisions.closure,
  );
  await machine.refresh.mergedCloudBranches.ended();

  await expect(machine.settled()).resolves.toEqual([undefined]);
  renameSync(away, machine.origin);
  expect(machine.head(branch)).toBe(machine.revisions.closure);
  await machine.read();
  expect(machine.head(branch)).toBe("");
  await expect(machine.settled()).resolves.toEqual([true]);
});

test("a held push delays no answer, and closing waits for its result", async () => {
  const machine = await finishedMachine();
  const gate = path.join(machine.fixture, "gate");
  mkdirSync(gate);
  const release = () => {
    writeFileSync(path.join(gate, "release"), "");
  };
  onTestFinished(release);
  machine.serving(
    "receive-pack",
    `: > '${gate}/held'\nwhile [ ! -f '${gate}/release' ]; do sleep 0.02; done`,
  );

  await expect(machine.check()).resolves.toMatchObject({ kind: "verified" });
  await expect.poll(() => existsSync(path.join(gate, "held"))).toBe(true);
  await expect(machine.check()).resolves.toMatchObject({ kind: "verified" });
  const closed = machine.refresh.close();
  expect(machine.head(branch)).toBe(machine.revisions.closure);
  release();
  await closed;

  expect(machine.head(branch)).toBe("");
  await expect(machine.settled()).resolves.toEqual([true]);
});

test.each([
  ["a lifecycle update", updateRecord],
  ["a late binding", (id: string, late: LaunchRecord) => bindRecord(id, late)],
  [
    "a replaced session",
    (id: string, late: LaunchRecord) =>
      replaceKeptSession(id, late.session, late),
  ],
])(
  "%s from before the deletion keeps the branch settled",
  async (...[, write]) => {
    const machine = await finishedMachine();
    const [before] = await keptRecords(machine.source.id);
    if (before === undefined) throw new Error("the launch is kept");
    await machine.read();
    await write(machine.source.id, before);
    await expect(machine.settled()).resolves.toEqual([true]);
  },
);
