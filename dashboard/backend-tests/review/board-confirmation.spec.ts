import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { confirmOriginTrunk } from "../../server/originTrunkConfirmation.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { judgeLaunchBase } from "../../server/baseCiStartGate.ts";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { backlogPath, git, opened } from "./verifiedOriginTrunkCase.ts";
import { bareReview } from "../support/heldUploadPack.ts";
import { unread } from "../../server/baseCiNearest.ts";

// Each upload-pack the Review repository's Git reaches origin with: one per
// probe and one per fetch.
function countedUploadPacks(fixture: string, review: string, origin: string) {
  const log = path.join(fixture, "counted-upload-pack.log");
  const gate = path.join(fixture, "counted-upload-pack");
  writeFileSync(log, "");
  writeFileSync(
    gate,
    `#!/bin/sh\nprintf 'call\\n' >> "${log}"\nexec git upload-pack "$@"\n`,
    { mode: 0o755 },
  );
  bareReview(review, origin, gate);
  return () => readFileSync(log, "utf8").split("\n").filter(Boolean).length;
}

async function confirmedAcrossRestarts() {
  const atA = "Backlog at A.\n";
  const atB = "Backlog at B.\n";
  const { repository, source, signal } = await opened(
    makeMe.aRepository
      .withRevision("a", { files: { [backlogPath]: atA } })
      .withRevision("b", { files: { [backlogPath]: atB } })
      .please(),
  );
  const { a, b } = repository.revisions;
  git(repository.origin, "update-ref", "refs/heads/main", a);
  const review = reviewRepositoryPath(source);
  const uploadPacks = countedUploadPacks(
    repository.fixture,
    review,
    repository.origin,
  );
  // A started server: nothing in memory, only the same machine records.
  const restarted = () => confirmOriginTrunk(source, signal);
  // A new launch's base judgment through a started server's refresh.
  const launchBase = async () => {
    const refresh = new ProjectRefresh();
    try {
      return await judgeLaunchBase(
        source,
        { path: repository.fixture, shown: "fixture" },
        refresh,
      );
    } finally {
      await refresh.close();
    }
  };
  const blockedRecordWrite = path.join(
    review,
    "open-dough-board-confirmation.json.tmp",
  );
  return {
    a: { revision: a, backlog: atA },
    b: { revision: b, backlog: atB },
    moveOriginTo: (revision: string) =>
      git(repository.origin, "update-ref", "refs/heads/main", revision),
    uploadPacks,
    restarted,
    launchBase,
    failRecordWrites: () => {
      mkdirSync(path.join(blockedRecordWrite, "held"), { recursive: true });
    },
    allowRecordWrites: () => {
      rmSync(blockedRecordWrite, { recursive: true, force: true });
    },
  };
}

test("a failed confirmation record answers the former confirmation after a restart until a retry records B", async () => {
  const board = await confirmedAcrossRestarts();
  const observedA = await board.restarted();
  expect(observedA).toMatchObject({ kind: "verified", ...board.a });
  if (observedA.kind !== "verified") throw new Error("A was not verified.");
  board.moveOriginTo(board.b.revision);
  board.failRecordWrites();
  await expect(board.restarted()).resolves.toEqual({
    kind: "verified",
    ...board.a,
    confirmedAt: observedA.confirmedAt,
    unrecorded: true,
  });
  await expect(board.restarted()).resolves.toEqual({
    kind: "verified",
    ...board.a,
    confirmedAt: observedA.confirmedAt,
    unrecorded: true,
  });
  board.allowRecordWrites();
  const observedB = await board.restarted();
  expect(observedB).toMatchObject({ kind: "verified", ...board.b });
  expect(observedB).not.toHaveProperty("unrecorded");
});

test("an unrecorded confirmation cannot pass a new launch's base", async () => {
  const board = await confirmedAcrossRestarts();
  await board.restarted();
  board.moveOriginTo(board.b.revision);
  board.failRecordWrites();
  await expect(board.launchBase()).resolves.toMatchObject(
    unread("The published head of main could not be verified"),
  );
});

test("an open whose record matches origin confirms a later time without fetching, after a restart", async () => {
  const board = await confirmedAcrossRestarts();
  board.moveOriginTo(board.b.revision);
  const first = await board.restarted();
  if (first.kind !== "verified") throw new Error("B was not verified.");
  const probeOnly = board.uploadPacks() + 1;
  const later = await board.restarted();
  expect(later).toMatchObject({ kind: "verified", ...board.b });
  if (later.kind !== "verified") throw new Error("B was not verified.");
  expect(later.confirmedAt > first.confirmedAt).toBe(true);
  expect(board.uploadPacks()).toBe(probeOnly);
});
