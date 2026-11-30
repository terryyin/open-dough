// What establishes nothing about a revision the ref names next.
// The comparison and commit read bounds belong to touchedBetweenViaGh.

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  asked,
  paths,
  pinsFor,
  repository,
  revisionA,
  revisionB,
  source,
} from "./revisionReuseComparisonHarness.ts";
import {
  boundBetween,
  commitSha,
  comparisonAnswer,
  filesAt,
  readVisit,
  visitAt,
} from "./revisionReuseBoundsCase.ts";

const profileSha = "f7e1a4c0d19f4e2a8c6b0d3e5f7a9c1b2d4e6f80";

for (const status of ["behind", "diverged"] as const) {
  test(`a revision ${status} A reuses nothing from the comparison, asks it once, and still reuses a listed record's blob`, async () => {
    const atA = filesAt(status);
    const seedAtB = makeMe.aProjectRevision.seedText(`${status} at B`);
    const atB = { ...atA, [paths.seed]: seedAtB };
    const bound = boundBetween(comparisonAnswer(status, [], []));
    const { pinned, calls } = pinsFor(
      new Map([
        [revisionA, atA],
        [revisionB, atB],
      ]),
      bound.touchedBetween,
    );
    const signal = new AbortController().signal;
    pinned.answeredBacklog(source, revisionA);
    pinned.heardNamed(source, revisionA);
    await pinned.reader(source, revisionA, signal)(paths.seed);
    const profileAtA = await pinned.blobReader(
      source,
      revisionA,
      signal,
    )({ path: paths.profile, sha: profileSha });
    calls.length = 0;
    pinned.namedByRef(source, revisionB);

    expect(await pinned.reader(source, revisionB, signal)(paths.seed)).toBe(
      seedAtB,
    );
    expect(
      await pinned.blobReader(
        source,
        revisionB,
        signal,
      )({
        path: paths.profile,
        sha: profileSha,
      }),
    ).toBe(profileAtA);
    await pinned.reader(source, revisionB, signal)(paths.plan);
    expect(calls).toEqual([
      asked(paths.seed, revisionB),
      asked(paths.plan, revisionB),
    ]);
    expect(bound.commits).toEqual([]);
    expect(bound.established()).toBeNull();
    expect(bound.compared).toEqual([
      { repository, base: revisionA, head: revisionB, perPage: 10 },
    ]);
  });
}

test("eleven commits between establish nothing: no per-commit read, and B is read as a first visit", async () => {
  const atA = filesAt("eleven");
  const seedAtB = makeMe.aProjectRevision.seedText("eleven at B");
  const atB = { ...atA, [paths.seed]: seedAtB };
  const eleven: string[] = [];
  for (let index = 0; index < 11; index += 1) eleven.push(commitSha(index));
  const bound = boundBetween(comparisonAnswer("ahead", eleven, ["src/app.ts"]));
  const { pinned, calls } = pinsFor(
    new Map([
      [revisionA, atA],
      [revisionB, atB],
    ]),
    bound.touchedBetween,
  );
  pinned.answeredBacklog(source, revisionA);
  pinned.heardNamed(source, revisionA);
  await readVisit(pinned, revisionA);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);

  await readVisit(pinned, revisionB);
  expect(
    await pinned.reader(
      source,
      revisionB,
      new AbortController().signal,
    )(paths.seed),
  ).toBe(seedAtB);
  expect(bound.established()).toBeNull();
  expect(bound.commits).toEqual([]);
  expect(bound.compared).toEqual([
    { repository, base: revisionA, head: revisionB, perPage: 10 },
  ]);
  expect(calls).toEqual(visitAt(revisionB));
});

test("a commit whose change list is cut at 300 files establishes nothing, and is asked once", async () => {
  const atA = filesAt("three-hundred");
  const atB = {
    ...atA,
    [paths.seed]: makeMe.aProjectRevision.seedText("three-hundred at B"),
  };
  const cutAt = commitSha(9);
  const cutFiles: {
    filename: string;
    status: string;
    previousFilename: null;
  }[] = [];
  for (let index = 0; index < 300; index += 1) {
    cutFiles.push({
      filename: `src/generated/${String(index)}.ts`,
      status: "modified",
      previousFilename: null,
    });
  }
  const bound = boundBetween(
    comparisonAnswer("ahead", [cutAt], ["src/app.ts"]),
    (commit) =>
      Promise.resolve({
        sha: commit,
        committerName: null,
        committedAt: null,
        login: null,
        avatar: null,
        files: cutFiles,
        whole: false,
      }),
  );
  const { pinned, calls } = pinsFor(
    new Map([
      [revisionA, atA],
      [revisionB, atB],
    ]),
    bound.touchedBetween,
  );
  pinned.answeredBacklog(source, revisionA);
  pinned.heardNamed(source, revisionA);
  await readVisit(pinned, revisionA);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);

  await readVisit(pinned, revisionB);
  expect(bound.established()).toBeNull();
  expect(bound.commits).toEqual([cutAt]);
  expect(bound.compared).toEqual([
    { repository, base: revisionA, head: revisionB, perPage: 10 },
  ]);
  expect(calls).toEqual(visitAt(revisionB));
});

test("a comparison naming 300 files establishes nothing: no commit is read, B is read as before, and the comparison is asked once", async () => {
  const atA = filesAt("three-hundred-compared");
  const atB = {
    ...atA,
    [paths.plan]: "# Plan read at B\n",
  };
  const many: string[] = [];
  for (let index = 0; index < 300; index += 1) {
    many.push(`src/generated/${String(index)}.ts`);
  }
  const bound = boundBetween(comparisonAnswer("ahead", [commitSha(1)], many));
  const { pinned, calls } = pinsFor(
    new Map([
      [revisionA, atA],
      [revisionB, atB],
    ]),
    bound.touchedBetween,
  );
  pinned.answeredBacklog(source, revisionA);
  pinned.heardNamed(source, revisionA);
  await readVisit(pinned, revisionA);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);

  await readVisit(pinned, revisionB);
  expect(
    await pinned.reader(
      source,
      revisionB,
      new AbortController().signal,
    )(paths.plan),
  ).toBe("# Plan read at B\n");
  expect(bound.established()).toBeNull();
  expect(bound.commits).toEqual([]);
  expect(bound.compared).toEqual([
    { repository, base: revisionA, head: revisionB, perPage: 10 },
  ]);
  expect(calls).toEqual(visitAt(revisionB));
});

test("a fresh process with an empty store reads B in full and does not compare", async () => {
  const files = filesAt("restart");
  const bound = boundBetween(
    comparisonAnswer("ahead", [commitSha(1)], ["src/app.ts"]),
  );
  const { pinned, calls } = pinsFor(
    new Map([[revisionB, files]]),
    bound.touchedBetween,
  );
  pinned.namedByRef(source, revisionB);

  await readVisit(pinned, revisionB);
  expect(calls).toEqual(visitAt(revisionB));
  expect(bound.compared).toEqual([]);
  expect(bound.commits).toEqual([]);
});
