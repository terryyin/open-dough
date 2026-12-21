// Which merged branch a Claude Code cloud execution left on origin goes, and
// which stays (../../server/cloudBranchDeletion.ts). One that stays after the
// closure is followed in ./kept-cloud-branch.spec.ts.
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { keptRecords } from "../../server/launchRecordStore.ts";
import {
  branch,
  closure,
  cloudLaunch,
  earlierLaunch,
  finished,
  finishedMachine,
  launch,
  machineWith,
  run,
  story,
  take,
} from "./mergedCloudBranchCase.ts";

const earlierBranch = "claude/find-atlases-earlier";

test("the branch goes once trunk holds the closure and the tip, and is never asked about again", async () => {
  const machine = await finishedMachine();
  const asked = machine.serving("upload-pack", "");
  const pushed = machine.serving("receive-pack", "");

  await expect(machine.read()).resolves.toMatchObject({ kind: "verified" });

  expect(machine.head(branch)).toBe("");
  expect(machine.head("main")).toBe(machine.revisions.closure);
  await expect(machine.settled()).resolves.toEqual([true]);
  expect(pushed()).toBe(1);
  const before = asked();
  await machine.read();
  expect(asked()).toBe(before + 1);
  expect(pushed()).toBe(1);
});

test("a project without a cloud execution to settle asks origin nothing more", async () => {
  const machine = await machineWith(finished, () => [
    makeMe.aLaunchRecord.executing(story).please(),
  ]);
  const demanded = vi.spyOn(machine.refresh.trunks, "demand");
  await machine.read();
  expect(demanded).toHaveBeenCalledTimes(1);
  expect(machine.head(branch)).toBe(machine.revisions.closure);
});

test.each([
  [
    "Take only, whose tip trunk already contains",
    run.withBranch("main", "take").withBranch(branch, "take").please(),
    undefined,
  ],
  [
    "closure on the story branch alone",
    run.withBranch("main", "take").withBranch(branch, "closure").please(),
    undefined,
  ],
  [
    "a tip trunk lacks after the closure",
    run.withBranch("main", "closure").withBranch(branch, "late").please(),
    { kind: "unmerged", branch, trunk: "main" },
  ],
])("the branch stays: %s", async (...[, description, stays]) => {
  const machine = await machineWith(description, ({ base }) => [
    cloudLaunch(base).please(),
  ]);
  const trunk = machine.head("main");
  const tip = machine.head(branch);
  const pushed = machine.serving("receive-pack", "");

  await machine.read();

  expect(machine.head(branch)).toBe(tip);
  expect(machine.head("main")).toBe(trunk);
  expect(pushed()).toBe(0);
  await expect(machine.hosted()).resolves.toEqual([
    { id: launch, ...(stays === undefined ? {} : { stays }) },
  ]);
});

const queued = makeMe.aRepository.withRevision("base", {
  backlog: { queued: [story] },
});
test.each([
  [
    "another launch's Take names the branch",
    queued
      .withRevision("take", take(earlierLaunch, "Yumi"))
      .withRevision("closure", closure),
  ],
  [
    "the launch's Take is for another story",
    queued
      .withRevision("take", take(launch, "Yumi", branch, "SEED-8#other"))
      .withRevision("closure", closure),
  ],
  [
    "two Takes name the launch",
    queued
      .withRevision("take", take(launch, "Yumi"))
      .withRevision("again", {
        ...take(launch, "Rina"),
        remove: [".planning/agents/yumi-chan.json"],
      })
      .withRevision("closure", { ...closure, remove: [] }),
  ],
  [
    "the Take adds no profile",
    queued
      .withRevision("take", {
        ...take(launch, "Yumi"),
        agentProfiles: [],
      })
      .withRevision("closure", { ...closure, remove: [] }),
  ],
  [
    "the profile names the project's own trunk",
    queued
      .withRevision("take", take(launch, "Yumi", "main"))
      .withRevision("closure", closure),
  ],
])("nothing is deleted when %s", async (...[, history]) => {
  const machine = await machineWith(
    history.withBranch(branch, "closure").please(),
    ({ base }) => [cloudLaunch(base).please()],
  );
  const pushed = machine.serving("receive-pack", "");
  await machine.read();
  expect(pushed()).toBe(0);
  expect(machine.head(branch)).toBe(machine.revisions.closure);
  expect(machine.head("main")).toBe(machine.revisions.closure);
});

test("of two runs of the story, only the branch trunk contains goes", async () => {
  const machine = await machineWith(
    queued
      .withRevision("earlier", take(earlierLaunch, "Rina", earlierBranch))
      .withRevision("unmerged", { files: { "work.txt": "unmerged\n" } })
      .withRevision("take", {
        ...take(launch, "Yumi"),
        parents: ["earlier"],
        remove: [".planning/agents/rina-chan.json"],
      })
      .withRevision("closure", closure)
      .withBranch(branch, "closure")
      .withBranch(earlierBranch, "unmerged")
      .please(),
    ({ base, earlier }) => [
      cloudLaunch(base, earlierLaunch).please(),
      cloudLaunch(earlier).please(),
    ],
  );

  await machine.read();

  expect(machine.head(branch)).toBe("");
  expect(machine.head(earlierBranch)).toBe(machine.revisions.unmerged);
  expect(machine.head("main")).toBe(machine.revisions.closure);
  // The reason is on the earlier run's record only.
  await expect(machine.hosted()).resolves.toEqual([
    {
      id: earlierLaunch,
      stays: { kind: "unmerged", branch: earlierBranch, trunk: "main" },
    },
    { id: launch, settled: true },
  ]);
});

test("a branch that moves between the check and the push keeps its new commit", async () => {
  const machine = await finishedMachine();
  const { origin, revisions } = machine;
  const pushed = machine.serving(
    "receive-pack",
    `git --git-dir='${origin}' update-ref 'refs/heads/${branch}' ${revisions.late}`,
  );

  await machine.read();

  // Refused once, then judged again at the tip trunk lacks.
  expect(pushed()).toBe(1);
  expect(machine.head(branch)).toBe(revisions.late);
  expect(machine.head("main")).toBe(revisions.closure);
  await expect(machine.settled()).resolves.toEqual([undefined]);
});

test("a branch already gone settles without a push", async () => {
  const machine = await machineWith(
    run.withBranch("main", "closure").please(),
    ({ base }) => [cloudLaunch(base).please()],
  );
  const pushed = machine.serving("receive-pack", "");
  await machine.read();
  expect(pushed()).toBe(0);
  await expect(machine.settled()).resolves.toEqual([true]);
});

test("a session already marked done still loses its merged branch and stays done", async () => {
  const doneAt = new Date().toISOString();
  const machine = await machineWith(finished, ({ base }) => [
    cloudLaunch(base).markedDoneAt(doneAt).please(),
  ]);
  await machine.read();
  expect(machine.head(branch)).toBe("");
  await expect(keptRecords(machine.source.id)).resolves.toMatchObject([
    { doneAt, hostedLaunch: { id: launch, settled: true } },
  ]);
});
