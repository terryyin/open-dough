// What becomes of a cloud execution's branch that stays on origin after its
// story's closure: the reason its launch record keeps, and when it is judged
// again (../../server/judgedCloudBranches.ts).
import { renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { MergedCloudBranches } from "../../server/mergedCloudBranches.ts";
import { git } from "../review/verifiedOriginTrunkCase.ts";
import {
  branch,
  finishedMachine,
  lateMachine,
  launch,
} from "./mergedCloudBranchCase.ts";

const minute = 60 * 1000;
const late = { id: launch, stays: { kind: "unmerged", branch, trunk: "main" } };
const settled = { id: launch, settled: true };
const refused = (answer: string) => ({
  id: launch,
  stays: { kind: "refused", branch, answer },
});

// A finished machine whose origin runs `script` before it accepts a push.
async function guardedMachine(script: string) {
  const machine = await finishedMachine();
  const hook = path.join(machine.origin, "hooks", "pre-receive");
  writeFileSync(hook, `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  return {
    ...machine,
    accept: () => {
      rmSync(hook);
    },
  };
}

test("a late commit keeps the branch until trunk contains it", async () => {
  const machine = await lateMachine();
  const { origin, revisions } = machine;
  await machine.read();
  await expect(machine.hosted()).resolves.toEqual([late]);
  expect(machine.head(branch)).toBe(revisions.late);

  git(origin, "update-ref", "refs/heads/main", revisions.late);
  await machine.read();

  expect(machine.head(branch)).toBe("");
  expect(machine.head("main")).toBe(revisions.late);
  await expect(machine.hosted()).resolves.toEqual([settled]);
});

test("a kept branch asks origin nothing at the same trunk revision for five minutes", async () => {
  const machine = await lateMachine();
  await machine.read();
  const asked = machine.serving("upload-pack", "");

  machine.clock.now += 5 * minute - 1;
  await machine.read();
  // The read's own check alone.
  expect(asked()).toBe(1);

  machine.clock.now += 1;
  await machine.read();
  expect(asked()).toBeGreaterThan(2);
  await expect(machine.hosted()).resolves.toEqual([late]);
});

test("a restarted dashboard judges a kept branch again", async () => {
  const machine = await lateMachine();
  await machine.read();
  git(machine.origin, "update-ref", "-d", `refs/heads/${branch}`);

  const { trunks, pinned } = machine.refresh;
  const restarted = new MergedCloudBranches(trunks, pinned);
  restarted.trunkVerified(machine.source, machine.revisions.closure);
  await restarted.ended();

  await expect(machine.hosted()).resolves.toEqual([settled]);
});

test("a branch removed by hand loses its reason", async () => {
  const machine = await lateMachine();
  await machine.read();
  git(machine.origin, "update-ref", "-d", `refs/heads/${branch}`);
  const pushed = machine.serving("receive-pack", "");

  machine.clock.now += 5 * minute;
  await machine.read();

  expect(pushed()).toBe(0);
  await expect(machine.hosted()).resolves.toEqual([settled]);
});

test("a reopened story's branch loses its reason and stays", async () => {
  const machine = await lateMachine();
  const { origin, revisions } = machine;
  await machine.read();

  git(origin, "update-ref", "refs/heads/main", revisions.take);
  await machine.read();

  await expect(machine.hosted()).resolves.toEqual([{ id: launch }]);
  expect(machine.head(branch)).toBe(revisions.late);
});

test("an unreachable origin keeps the last reason, and the next check asks again", async () => {
  const machine = await lateMachine();
  await machine.read();
  const away = `${machine.origin}.away`;
  renameSync(machine.origin, away);
  machine.clock.now += 5 * minute;

  machine.refresh.mergedCloudBranches.trunkVerified(
    machine.source,
    machine.revisions.closure,
  );
  await machine.refresh.mergedCloudBranches.ended();
  await expect(machine.hosted()).resolves.toEqual([late]);

  renameSync(away, machine.origin);
  git(machine.origin, "update-ref", "-d", `refs/heads/${branch}`);
  await machine.read();
  await expect(machine.hosted()).resolves.toEqual([settled]);
});

test("a refused deletion keeps the hook's reason until a later pass deletes the branch", async () => {
  const machine = await guardedMachine(
    `echo 'Branches are kept for audit.' >&2\necho 'Ask the release team.'\nexit 1`,
  );
  const { closure } = machine.revisions;
  await machine.read();
  expect(machine.head(branch)).toBe(closure);
  expect(machine.head("main")).toBe(closure);
  await expect(machine.hosted()).resolves.toEqual([
    refused(
      "Branches are kept for audit. Ask the release team. (pre-receive hook declined)",
    ),
  ]);

  machine.accept();
  machine.clock.now += 5 * minute;
  await machine.read();

  expect(machine.head(branch)).toBe("");
  expect(machine.head("main")).toBe(closure);
  await expect(machine.hosted()).resolves.toEqual([settled]);
});

test("a hook that says nothing leaves Git's reason for the refusal", async () => {
  const machine = await guardedMachine("exit 1");
  await machine.read();
  await expect(machine.hosted()).resolves.toEqual([
    refused("pre-receive hook declined"),
  ]);
});

test("the kept answer holds no control characters or credentials and is bounded", async () => {
  // U+0086 is a control character every Git passes on: newer ones print an ASCII
  // control character as text, such as ^G.
  const machine = await guardedMachine(
    `printf '\\033[31mGH013:\\033[0m\u0086 see https://me:secret@example.test/rules with ghp_abc123\\n%01000d\\n' 0 >&2\nexit 1`,
  );
  await machine.read();
  const said = "GH013: see https://example.test/rules with … ";
  await expect(machine.hosted()).resolves.toEqual([
    refused(
      `${said}${"0".repeat(600 - said.length)}… (pre-receive hook declined)`,
    ),
  ]);
});
