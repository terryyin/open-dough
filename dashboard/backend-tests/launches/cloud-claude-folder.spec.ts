// The one folder a project's Claude Code cloud submissions use: the developer
// trusts it once, launches take turns in it, and nothing but a folder the
// dashboard made is ever replaced.
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { beforeEach, expect, test } from "vitest";
import { closeClaudeCloudClients } from "../../server/hosts/claude/cloud.ts";
import { submissionCheckoutsRemoved } from "../../server/submissionCheckout.ts";
import {
  createdSessionOutput,
  trustQuestion,
} from "../../test-support/support/claudeCloudClient.ts";
import { claudeCloudCase, printing } from "../support/claudeCloudCase.ts";

let machine: Awaited<ReturnType<typeof claudeCloudCase>>;
beforeEach(async () => {
  machine = await claudeCloudCase();
});

const creates = printing(createdSessionOutput());

async function leftUntrusted() {
  machine.installClaude(
    `show(${JSON.stringify(trustQuestion("/the/folder"))}); stay();`,
  );
  expect(await machine.start().settled).toMatchObject({
    kind: "failed",
    reason: "folder-not-trusted",
    explanation: expect.stringContaining(
      `nothing was submitted. Run \`cd '${machine.folder}' && claude\` once in a terminal, choose "Yes, I trust this folder"`,
    ) as string,
  });
  await submissionCheckoutsRemoved();
}

test("a folder left for trusting is replaced by the next launch", async () => {
  await leftUntrusted();
  expect(existsSync(path.join(machine.folder, ".git"))).toBe(true);
  expect(machine.typed()).toBe("");
  expect(await machine.sessions()).toEqual([]);
  writeFileSync(path.join(machine.folder, "left.txt"), "by the trusted visit");

  machine.installClaude(
    `if (fs.existsSync("left.txt")) process.exit(1); ${creates}`,
  );
  expect(await machine.start().settled).toMatchObject({ kind: "launched" });

  await expect.poll(() => existsSync(machine.folder)).toBe(false);
});

const mine = () => machine.inMachine("mine");
test.each<[string, () => void]>([
  [
    "a folder of mine",
    () => {
      mkdirSync(machine.folder, { recursive: true });
      writeFileSync(path.join(machine.folder, "work.txt"), "mine");
    },
  ],
  [
    "a link to a folder of mine",
    () => {
      mkdirSync(path.dirname(machine.folder), { recursive: true });
      mkdirSync(mine());
      writeFileSync(path.join(mine(), "work.txt"), "mine");
      symlinkSync(mine(), machine.folder);
    },
  ],
  [
    "a link above it",
    () => {
      const above = path.dirname(path.dirname(machine.folder));
      mkdirSync(path.dirname(above), { recursive: true });
      mkdirSync(path.join(mine(), "open-dough/checkout"), { recursive: true });
      writeFileSync(path.join(mine(), "open-dough/checkout/work.txt"), "mine");
      symlinkSync(mine(), above);
    },
  ],
])(
  "%s at its place is left alone and nothing is submitted",
  async (...[, put]) => {
    machine.installClaude(creates);
    put();
    const before = lstatSync(machine.folder).ino;

    expect(await machine.start().settled).toMatchObject({
      kind: "failed",
      reason: "start-refused",
      explanation: expect.stringContaining("left as it is") as string,
    });

    expect(machine.submissions()).toEqual([]);
    expect(lstatSync(machine.folder).ino).toBe(before);
    expect(readFileSync(path.join(machine.folder, "work.txt"), "utf8")).toBe(
      "mine",
    );
  },
);

test("a second launch is refused while the first still submits", async () => {
  machine.installClaude("stay();");
  const first = machine.start();
  await machine.submitting();

  expect(await machine.start().settled).toMatchObject({
    kind: "failed",
    explanation: expect.stringContaining("still being submitted") as string,
  });

  expect(existsSync(path.join(machine.folder, ".git"))).toBe(true);
  expect(machine.submissions()).toHaveLength(1);
  closeClaudeCloudClients();
  expect(await first.settled).toMatchObject({ kind: "uncertain" });
});

test.each([
  ["a running dashboard holds it", () => process.ppid, "failed"],
  [
    "the dashboard that held it is gone",
    () => spawnSync(process.execPath, ["-e", ""]).pid,
    "launched",
  ],
])(
  "when %s, the folder's turn is settled across processes",
  async (...[, owner, kind]) => {
    machine.installClaude(creates);
    const lock = path.join(path.dirname(machine.folder), "checkout.lock");
    mkdirSync(lock, { recursive: true });
    writeFileSync(path.join(lock, "owner"), `${String(owner())}\n`);

    expect(await machine.start().settled).toMatchObject({ kind });
  },
);

test("a closing dashboard ends a client that ignores its hangup and removes the folder", async () => {
  machine.installClaude('process.on("SIGHUP", () => {}); stay();');
  const { settled } = machine.start();
  await machine.submitting();

  closeClaudeCloudClients();
  await submissionCheckoutsRemoved();

  expect(await settled).toMatchObject({ kind: "uncertain" });
  expect(existsSync(machine.folder)).toBe(false);
});
