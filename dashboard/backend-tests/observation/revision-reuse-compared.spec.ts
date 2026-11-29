// Reuse at a new pin accounts for concurrent reads, merge changes, and renames.

import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { commitViaGh } from "../../server/ghCommit.ts";
import { isNotFound } from "../../server/ghFailure.ts";
import type { PinnedTexts } from "../../server/pinnedTexts.ts";
import {
  agentsDirectory,
  asked,
  betweenCommit,
  commitTouching,
  comparedWith,
  comparisonAnswer,
  doneDirectory,
  heldCommit,
  modified,
  oneComparison,
  paths,
  pinsFor,
  readingCommits,
  renamed,
  revisionA,
  revisionB,
  source,
} from "./revisionReuseComparisonHarness.ts";

const mergeCommit = "c0".repeat(20);
const comparisonRename = "0c".repeat(20);
const commitRename = "1c".repeat(20);

function comparedPins(
  byRevision: Parameters<typeof pinsFor>[0],
  answer: string,
  readCommit: typeof commitViaGh,
) {
  const { compared, touchedBetween } = comparedWith(() =>
    Promise.resolve(answer),
  );
  return { ...pinsFor(byRevision, touchedBetween, readCommit), compared };
}

async function retainAtA(pinned: PinnedTexts): Promise<void> {
  const signal = new AbortController().signal;
  pinned.answeredBacklog(source, revisionA);
  pinned.heardNamed(source, revisionA);
  const read = pinned.reader(source, revisionA, signal);
  const list = pinned.lister(source, revisionA, signal);
  await read(paths.backlog);
  await read(paths.seed);
  await read(paths.otherSeed);
  await read(paths.plan);
  await read(paths.settings);
  const profiles = await list(agentsDirectory);
  const readBlob = pinned.blobReader(source, revisionA, signal);
  for (const file of profiles) {
    await readBlob({ path: `${agentsDirectory}/${file.name}`, sha: file.sha });
  }
  await list(doneDirectory);
}

test("a read at B that arrives while another awaits the commit between waits on the same comparison", async () => {
  const files = makeMe.aProjectRevision.labeled("coinciding").please().files;
  const commits: string[] = [];
  const held = heldCommit(
    commitTouching(betweenCommit, [modified("src/app.ts")]),
    commits,
  );
  const { pinned, calls, compared } = comparedPins(
    new Map([
      [revisionA, files],
      [revisionB, files],
    ]),
    comparisonAnswer([betweenCommit]),
    held.read,
  );
  await retainAtA(pinned);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);
  const signal = new AbortController().signal;
  const read = pinned.reader(source, revisionB, signal);

  expect(await read(paths.backlog)).toBe(files[paths.backlog]);
  expect(compared).toEqual([]);

  let seedSettled = false;
  const seed = read(paths.seed).finally(() => {
    seedSettled = true;
  });
  await held.arrived;
  const profiles = pinned.lister(source, revisionB, signal)(agentsDirectory);
  await Promise.resolve();

  expect(seedSettled).toBe(false);
  expect(compared).toEqual([oneComparison()]);
  expect(commits).toEqual([betweenCommit]);

  held.release();
  expect(await seed).toBe(files[paths.seed]);
  expect(await profiles).toEqual(
    await pinned.lister(source, revisionA, signal)(agentsDirectory),
  );
  expect(compared).toEqual([oneComparison()]);
  expect(commits).toEqual([betweenCommit]);
  expect(calls).toEqual([asked(paths.backlog, revisionB)]);
});

test("a seed that differs between A and B is read at B though the merge between does not name it", async () => {
  const project = makeMe.aProjectRevision.labeled("merged");
  const atA = project.please().files;
  const mergedText = project.seedText("merged at B");
  const atB = { ...atA, [paths.seed]: mergedText };
  const commits: string[] = [];
  const { pinned, calls, compared } = comparedPins(
    new Map([
      [revisionA, atA],
      [revisionB, atB],
    ]),
    comparisonAnswer([mergeCommit], [paths.seed], [""]),
    readingCommits(
      new Map([
        [mergeCommit, commitTouching(mergeCommit, [modified("src/app.ts")])],
      ]),
      commits,
    ),
  );
  await retainAtA(pinned);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);
  const signal = new AbortController().signal;
  const read = pinned.reader(source, revisionB, signal);

  expect(await read(paths.backlog)).toBe(atA[paths.backlog]);
  expect(await read(paths.seed)).toBe(mergedText);
  expect(await read(paths.otherSeed)).toBe(atA[paths.otherSeed]);
  expect(await read(paths.plan)).toBe(atA[paths.plan]);
  expect(await read(paths.settings)).toBe(atA[paths.settings]);
  expect(calls).toEqual([
    asked(paths.backlog, revisionB),
    asked(paths.seed, revisionB),
  ]);
  expect(compared).toEqual([oneComparison()]);
  expect(commits).toEqual([mergeCommit]);
});

test("a seed the comparison names as renamed away, though no commit between does, is missing at B", async () => {
  const atA = makeMe.aProjectRevision.labeled("renamed").please().files;
  const renamedText = atA[paths.otherSeed] ?? "";
  const atB = {
    ...Object.fromEntries(
      Object.entries(atA).filter(([filePath]) => filePath !== paths.otherSeed),
    ),
    [paths.newSeed]: renamedText,
  };
  const commits: string[] = [];
  const { pinned, calls, compared } = comparedPins(
    new Map([
      [revisionA, atA],
      [revisionB, atB],
    ]),
    comparisonAnswer([comparisonRename], [paths.newSeed], [paths.otherSeed]),
    readingCommits(
      new Map([
        [
          comparisonRename,
          commitTouching(comparisonRename, [modified("src/app.ts")]),
        ],
      ]),
      commits,
    ),
  );
  await retainAtA(pinned);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);
  const signal = new AbortController().signal;
  const read = pinned.reader(source, revisionB, signal);

  await read(paths.backlog);
  const missing = read(paths.otherSeed);
  await expect(missing.then(() => false, isNotFound)).resolves.toBe(true);
  expect(calls).toEqual([
    asked(paths.backlog, revisionB),
    asked(paths.otherSeed, revisionB),
  ]);
  expect(compared).toEqual([oneComparison()]);
  expect(commits).toEqual([comparisonRename]);
});

test("a seed a commit between renames away, though the comparison does not name it, is missing at B and its new path is read", async () => {
  const project = makeMe.aProjectRevision.labeled("renamed by a commit");
  const atA = project.please().files;
  const atB = project
    .with({
      backlog: project.backlogNaming(project.newSeedEntry),
      files: { [paths.newSeed]: project.newSeedText },
      remove: [paths.otherSeed],
    })
    .please().files;
  const commits: string[] = [];
  const { pinned, calls, compared } = comparedPins(
    new Map([
      [revisionA, atA],
      [revisionB, atB],
    ]),
    comparisonAnswer([commitRename]),
    readingCommits(
      new Map([
        [
          commitRename,
          commitTouching(commitRename, [
            modified(paths.backlog),
            renamed(paths.newSeed, paths.otherSeed),
          ]),
        ],
      ]),
      commits,
    ),
  );
  await retainAtA(pinned);
  calls.length = 0;
  pinned.namedByRef(source, revisionB);
  const signal = new AbortController().signal;
  const read = pinned.reader(source, revisionB, signal);

  await read(paths.backlog);
  const missing = read(paths.otherSeed);
  await expect(missing.then(() => false, isNotFound)).resolves.toBe(true);
  expect(await read(paths.newSeed)).toBe(project.newSeedText);
  expect(calls).toEqual([
    asked(paths.backlog, revisionB),
    asked(paths.otherSeed, revisionB),
    asked(paths.newSeed, revisionB),
  ]);
  expect(compared).toEqual([oneComparison()]);
  expect(commits).toEqual([commitRename]);
});
