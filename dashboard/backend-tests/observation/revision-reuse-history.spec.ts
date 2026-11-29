// Last-committed times at the next pin reuse the previous times only
// for paths the intervening commits did not touch.

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { CommitRecord } from "../../server/ghCommit.ts";
import type { PinnedTexts } from "../../server/pinnedTexts.ts";
import {
  changed,
  commitRecord,
  commitSha,
  historyPins,
  paths,
  revisionA,
  revisionB,
  source,
  type HistoryCalls,
} from "./revisionReuseHistoryHarness.ts";

const planAtA = "2026-10-03T08:00:00.000Z";
const seedAtA = "2026-10-03T09:00:00.000Z";

function heldAtA(): {
  records: Map<string, CommitRecord>;
  commitTimes: Map<string, string>;
} {
  return {
    records: new Map(),
    commitTimes: new Map([
      [`${revisionA}\0${paths.plan}`, planAtA],
      [`${revisionA}\0${paths.seed}`, seedAtA],
    ]),
  };
}

async function factsAt(
  pinned: PinnedTexts,
  revision: string,
  signal: AbortSignal,
) {
  const time = pinned.committer(source, revision, signal);
  return {
    plan: await time(paths.plan),
    seed: await time(paths.seed),
  };
}

function published(label: string, atB: Readonly<Record<string, string>>) {
  const atA = makeMe.aProjectRevision.labeled(label).please().files;
  return new Map<string, Readonly<Record<string, string>>>([
    [revisionA, atA],
    [revisionB, atB],
  ]);
}

test("an unrelated commit lets last-committed times at B be answered from A without listing any history", async () => {
  const unrelated = commitSha(0x13);
  const held = heldAtA();
  held.records.set(
    unrelated,
    commitRecord(
      unrelated,
      [changed("src/app.ts", "modified")],
      "Fixture Committer",
      "2026-10-04T08:00:00.000Z",
    ),
  );
  const files = makeMe.aProjectRevision
    .labeled("history-unrelated")
    .please().files;
  const { pinned, signal, calls, moved, settle } = historyPins({
    files: new Map([
      [revisionA, files],
      [revisionB, files],
    ]),
    ...held,
    between: [unrelated],
  });
  const atA = await factsAt(pinned, revisionA, signal);
  settle();
  moved();

  const atB = await factsAt(pinned, revisionB, signal);

  expect(calls).toEqual({
    commitTimes: [],
    commits: [unrelated],
    files: [],
    compared: [{ base: revisionA, head: revisionB }],
  } satisfies HistoryCalls);
  expect(atB.plan).toBe(atA.plan);
  expect(atB.seed).toBe(atA.seed);
});

test("only the touched plan gets its last-committed time read again at B", async () => {
  const modifying = commitSha(0x16);
  const touchedAt = "2026-10-06T08:00:00.000Z";
  const held = heldAtA();
  held.records.set(
    modifying,
    commitRecord(
      modifying,
      [changed(paths.plan, "modified")],
      "Mo Modifier",
      touchedAt,
    ),
  );
  held.commitTimes.set(`${revisionB}\0${paths.plan}`, touchedAt);
  const files = makeMe.aProjectRevision
    .labeled("history-touched")
    .please().files;
  const { pinned, signal, calls, moved, settle } = historyPins({
    files: published("history-touched", {
      ...files,
      [paths.plan]: "# Plan touched\n",
    }),
    ...held,
    between: [modifying],
  });
  const atA = await factsAt(pinned, revisionA, signal);
  settle();
  moved();

  const atB = await factsAt(pinned, revisionB, signal);

  expect(calls.commitTimes).toEqual([`${paths.plan}@${revisionB}`]);
  expect(calls.commits).toEqual([modifying]);
  expect(calls.files).toEqual([]);
  expect(calls.compared).toEqual([{ base: revisionA, head: revisionB }]);
  expect(atB.plan).toBe(touchedAt);
  expect(atB.seed).toBe(atA.seed);
});
