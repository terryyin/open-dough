import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { performDoneCatalogRead } from "../../server/doneCatalogRead.ts";
import { GhFailure, runGh } from "../../server/ghRead.ts";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { verifiedTrunk } from "../../server/performedRefRead.ts";
import { reportedFailure } from "../../server/readFailureMessage.ts";
import { listedAt, showAt } from "../../test-support/committedOriginRepo.ts";
import { directoryListingAnswer } from "../../test-support/listingAnswers.ts";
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
import { parseRequest } from "../../test-support/support/ghRequest.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource.openDough.please();
const upstream = vi.mocked(runGh);
let pinned: PinnedTexts;
type Files = ReturnType<typeof publishedDone>;

async function serve(
  firstFiles: Files,
  laterFiles = firstFiles,
  body = (...[, text]: [string, string]) => Promise.resolve(text),
) {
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
  const { origin, revisions } = open.repository;
  pinned = open.pinned;
  expect(verifiedTrunk(await open.read("first")).revision).toBe(
    revisions.first,
  );
  upstream.mockReset().mockImplementation((args) => {
    const request = parseRequest(args);
    if (
      (request.kind !== "content" && request.kind !== "listing") ||
      request.repository !== source.repository
    )
      throw new Error(`Unexpected GitHub request: ${args.join(" ")}`);
    const { path, revision } = request;
    if (request.kind === "listing") {
      const files = listedAt(origin, revision, path) ?? [];
      return Promise.resolve(directoryListingAnswer(path, files).body);
    }
    const text = showAt(origin, revision, path);
    if (text === undefined) throw new Error(`Unpublished path ${path}`);
    return path === catalogPath ? Promise.resolve(text) : body(path, text);
  });
  return { ...revisions, publishLater: () => open.read("later") };
}

const contentPaths = () =>
  upstream.mock.calls
    .map(([args]) => parseRequest(args))
    .flatMap((request) => (request.kind === "content" ? [request.path] : []));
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
  const { first } = await serve(files);
  await expect(read(first)).resolves.toEqual(catalogAnswer(first, files));
  expect(contentPaths()).toEqual([catalogPath]);
  const named = recordsIn(files).slice(0, 3);
  const next = fileOf(identityOf("named", 8));
  upstream.mockClear();
  await expect(read(first, named)).resolves.toEqual(
    bodyAnswer(first, files, named),
  );
  expect(contentPaths()).toEqual(
    named.map((name) => `${doneDirectory}/${name}`),
  );
  upstream.mockClear();
  await expect(read(first, [...named, next])).resolves.toEqual(
    bodyAnswer(first, files, [...named, next]),
  );
  expect(contentPaths()).toEqual([`${doneDirectory}/${next}`]);
});

test("a later catalog fetches only new or changed bodies and keeps the earlier pin", async () => {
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
  upstream.mockClear();
  expect(verifiedTrunk(await publishLater()).revision).toBe(later);
  await expect(read(later)).resolves.toEqual(catalogAnswer(later, newFiles));
  const newNames = recordsIn(newFiles);
  await expect(read(later, newNames)).resolves.toEqual(
    bodyAnswer(later, newFiles, newNames),
  );
  expect(contentPaths().sort()).toEqual(
    [catalogPath, pathOf(added), pathOf(changed)].sort(),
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
  const { first } = await serve(files, files, async (...[, text]) => {
    active += 1;
    highWater = Math.max(active, highWater);
    await held;
    active -= 1;
    return text;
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
    const { first } = await serve(files, files, async (record, text) => {
      if (record === sibling) siblingStarted();
      if (record === failed) {
        await started;
        throw new GhFailure({ kind: "unreachable" });
      }
      return text;
    });
    const names = [failedIdentity, siblingIdentity].map(fileOf);
    if (order === "before") names.reverse();
    const outcome = await read(first, names, naming).catch((error: unknown) =>
      reportedFailure(error, source, naming.mock.lastCall?.[0] ?? ""),
    );
    expect(outcome).toMatchObject({
      message: `The local GitHub CLI could not reach GitHub while reading ${failed} at ${first}.`,
      recovery: "transient",
    });
  },
);
