import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performDoneCatalogRead } from "../../server/doneCatalogRead.ts";
import { textAtTree } from "../../server/gitTreeFiles.ts";
import { runGh } from "../../server/ghRead.ts";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { verifiedTrunk } from "../../server/performedRefRead.ts";
import { reportedFailure } from "../../server/readFailureMessage.ts";
import {
  catalogOf,
  catalogPath,
  doneDirectory,
  doneRecords,
  fileOf,
  identityOf,
  pathOf,
  publishedDone,
} from "../../test-support/support/doneCatalogReads.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

vi.mock(import("../../server/gitTreeFiles.ts"), async (original) => {
  const git = await original();
  return { ...git, textAtTree: vi.fn(git.textAtTree) };
});

const source = makeMe.aPublishedSource.openDough.please();
const upstream = vi.mocked(runGh);
const treeText = vi.mocked(textAtTree);
let pinned: PinnedTexts;
type Files = ReturnType<typeof publishedDone>;

async function serve(firstFiles: Files, laterFiles = firstFiles) {
  const open = await opened(
    makeMe.aRepository
      .withRevision("first", { files: firstFiles })
      .withRevision("later", {
        files: laterFiles,
        remove: Object.keys(firstFiles).filter((path) => !(path in laterFiles)),
      })
      .please(),
    source,
  );
  const { fixture, revisions } = open.repository;
  const remote = stubRemoteRequestRecording(fixture);
  pinned = open.pinned;
  expect(verifiedTrunk(await open.read("first")).revision).toBe(
    revisions.first,
  );
  upstream.mockClear();
  treeText.mockReset();
  return { ...revisions, remote, publishLater: () => open.read("later") };
}

const contentPaths = () => treeText.mock.calls.map(([, , path]) => path);
const read = (revision: string, files?: readonly string[], naming = vi.fn()) =>
  performDoneCatalogRead(
    pinned,
    source,
    files === undefined
      ? { kind: "done-catalog-at", revision }
      : { kind: "done-bodies-at", revision, files },
    new AbortController().signal,
    naming,
  );
const recordsIn = (files: Files) =>
  catalogOf(files).records.map(({ fileName }) => fileName);
const catalogAnswer = (revision: string, files: Files) => ({
  kind: "answered",
  answer: { revision, catalog: files[catalogPath] },
});
const bodyAnswer = (
  revision: string,
  files: Files,
  names: readonly string[],
) => ({
  kind: "answered",
  answer: {
    revision,
    records: names.map((name) => {
      const path = `${doneDirectory}/${name}`;
      return { path, text: files[path] };
    }),
  },
});

function holdingBodies() {
  let resolve = () => {};
  const promise = new Promise<void>((release) => {
    resolve = release;
  });
  return { promise, resolve };
}

test("reads just the requested catalogued records and reuses the same blobs", async () => {
  const files = publishedDone({ doneRecords: doneRecords("named", 12) });
  const { first, remote } = await serve(files);
  const before = remote.requests();
  await expect(read(first)).resolves.toEqual(catalogAnswer(first, files));
  expect(contentPaths()).toEqual([catalogPath]);
  const named = recordsIn(files).slice(0, 3);
  const next = fileOf(identityOf("named", 8));
  treeText.mockClear();
  await expect(read(first, named)).resolves.toEqual(
    bodyAnswer(first, files, named),
  );
  expect(contentPaths()).toEqual(
    named.map((name) => `${doneDirectory}/${name}`),
  );
  treeText.mockClear();
  await expect(read(first, [...named, next])).resolves.toEqual(
    bodyAnswer(first, files, [...named, next]),
  );
  expect(contentPaths()).toEqual([`${doneDirectory}/${next}`]);
  expect(upstream).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual(before);
});

test("a later catalog opens its exact bodies and keeps the earlier pin", async () => {
  const done = doneRecords("changed", 4);
  const removed = identityOf("changed", 0);
  const changed = identityOf("changed", 1);
  const added = identityOf("changed", 9);
  const oldFiles = publishedDone({ doneRecords: done });
  const newFiles = publishedDone({
    doneRecords: [
      ...done.filter(
        ({ identity }) => identity !== changed && identity !== removed,
      ),
      makeMe.aDoneRecord
        .completed({ identity: changed, title: "Retitled" })
        .please(),
      makeMe.aDoneRecord
        .completed({ identity: added, title: "Newly done" })
        .please(),
    ],
  });
  const { first, later, publishLater } = await serve(oldFiles, newFiles);
  const oldNames = recordsIn(oldFiles);
  await expect(read(first, oldNames)).resolves.toEqual(
    bodyAnswer(first, oldFiles, oldNames),
  );
  treeText.mockClear();
  expect(verifiedTrunk(await publishLater()).revision).toBe(later);
  await expect(read(later)).resolves.toEqual(catalogAnswer(later, newFiles));
  const newNames = recordsIn(newFiles);
  await expect(read(later, newNames)).resolves.toEqual(
    bodyAnswer(later, newFiles, newNames),
  );
  expect(contentPaths().sort()).toEqual(
    [catalogPath, ...newNames.map((name) => `${doneDirectory}/${name}`)].sort(),
  );
  upstream.mockClear();
  await expect(read(later, [fileOf(removed)])).resolves.toMatchObject({
    kind: "refused",
    status: 404,
  });
  await expect(read(first, [fileOf(changed)])).resolves.toEqual(
    bodyAnswer(first, oldFiles, [fileOf(changed)]),
  );
  expect(upstream).not.toHaveBeenCalled();
});

test("returns a catalogued unreadable body as published", async () => {
  const name = "SEED-200_malformed.json";
  const path = `${doneDirectory}/${name}`;
  const text = '{"schemaVersion":2}\n';
  const files = publishedDone({
    doneRecords: doneRecords("malformed", 2),
    files: { [path]: text },
  });
  const { first } = await serve(files);
  await expect(read(first, [name])).resolves.toEqual({
    kind: "answered",
    answer: { revision: first, records: [{ path, text }] },
  });
  expect(contentPaths()).toEqual([catalogPath, path]);
});

test("reads independent record blobs together with at most four outstanding", async () => {
  const files = publishedDone({ doneRecords: doneRecords("parallel", 6) });
  const names = recordsIn(files);
  const { promise: held, resolve: release } = holdingBodies();
  let active = 0;
  let highWater = 0;
  const { first } = await serve(files);
  treeText.mockImplementation(async (...[, , path]) => {
    const text = files[path];
    if (text === undefined) throw new Error(`No fixture file ${path}`);
    if (path === catalogPath) return { kind: "text", text };
    active += 1;
    highWater = Math.max(active, highWater);
    await held;
    active -= 1;
    return { kind: "text", text };
  });
  const answer = read(first, names);
  try {
    await expect.poll(() => active).toBe(4);
  } finally {
    release();
  }
  await expect(answer).resolves.toEqual(bodyAnswer(first, files, names));
  expect(highWater).toBe(4);
});

test.each(["before", "after"] as const)(
  "names the failed path when a sibling is requested %s it",
  async (order) => {
    const files = publishedDone({ doneRecords: doneRecords("failed", 3) });
    const failedIdentity = identityOf("failed", 1);
    const siblingIdentity = identityOf("failed", 2);
    const failed = pathOf(failedIdentity);
    const sibling = pathOf(siblingIdentity);
    const naming = vi.fn<(reading: string) => void>();
    const { promise: started, resolve: siblingStarted } = holdingBodies();
    const { first } = await serve(files);
    treeText.mockImplementation(async (...[, , record]) => {
      if (record === sibling) siblingStarted();
      if (record === failed) {
        await started;
        return { kind: "unavailable", explanation: "Missing blob object" };
      }
      const text = files[record];
      if (text === undefined) throw new Error(`No fixture file ${record}`);
      return { kind: "text", text };
    });
    const names = [failedIdentity, siblingIdentity].map(fileOf);
    if (order === "before") names.reverse();
    const outcome = await read(first, names, naming).catch((error: unknown) =>
      reportedFailure(error, source, naming.mock.lastCall?.[0] ?? ""),
    );
    expect(outcome).toMatchObject({
      message: `Local Git could not read ${failed} at ${first} from the Review repository.`,
      recovery: undefined,
    });
  },
);
