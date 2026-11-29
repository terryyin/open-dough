import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { doneRecordPath } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-done-record.mjs";
import { performDoneCatalogRead } from "../../server/doneCatalogRead.ts";
import { GhFailure, runGh } from "../../server/ghRead.ts";
import { verifiedTrunk } from "../../server/performedRefRead.ts";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { verifiedOriginTrunk } from "../../server/verifiedOriginTrunk.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import { listedAt, showAt } from "../../test-support/committedOriginRepo.ts";
import { directoryListingAnswer } from "../../test-support/listingAnswers.ts";
import { routeOriginThroughHome } from "../../test-support/support/fixtureOriginRoute.ts";
import {
  catalogOf,
  catalogPath,
  doneDirectory,
  doneRecords,
  fileOf,
  identityOf,
  publishedDone,
} from "../../test-support/support/doneCatalogReads.ts";
import { parseRequest } from "../../test-support/support/ghRequest.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";

vi.mock(import("../../server/ghRead.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  runGh: vi.fn(),
}));

const openDough = makeMe.aPublishedSource.openDough.please();
const otherProject = makeMe.aPublishedSource.pygardon.please();
const upstream = vi.mocked(runGh);
type PublishedFiles = ReturnType<typeof publishedDone>;
let pinned: PinnedTexts;

async function publish(files: PublishedFiles) {
  const open = await opened(
    makeMe.aRepository
      .withRevision("earlier")
      .withRevision("published", { files })
      .please(),
    openDough,
  );
  const { origin, revisions } = open.repository;
  pinned = open.pinned;
  upstream.mockReset().mockImplementation((args) => {
    const request = parseRequest(args);
    if (request.kind !== "listing" && request.kind !== "content")
      throw new Error(`Unexpected GitHub request: ${args.join(" ")}`);
    const { path, revision } = request;
    if (request.kind === "listing") {
      const files = listedAt(origin, revision, path) ?? [];
      const listing = directoryListingAnswer(path, files);
      if (listing.status === 200) return Promise.resolve(listing.body);
    } else {
      const text = showAt(origin, revision, path);
      if (text !== undefined) return Promise.resolve(text);
    }
    return Promise.reject(new GhFailure({ kind: "http", status: 404 }));
  });
  const revision = revisions.published;
  const verify = async (pin: "earlier" | "published") => {
    expect(verifiedTrunk(await open.read(pin)).revision).toBe(revisions[pin]);
  };
  return { ...open, revision, verify };
}

const read = (
  source: PublishedSource,
  revision: string,
  files?: readonly string[],
) =>
  performDoneCatalogRead(
    pinned,
    source,
    files === undefined
      ? { kind: "done-catalog-at", revision }
      : { kind: "done-bodies-at", revision, files },
    new AbortController().signal,
    vi.fn(),
  );

const asked = () => upstream.mock.calls.map(([args]) => parseRequest(args));
const catalogAnswer = (catalog: string | undefined, pin: string) => ({
  kind: "answered",
  answer: { revision: pin, catalog },
});
async function expectAgreedCatalog(files: PublishedFiles, revision: string) {
  await expect(read(openDough, revision)).resolves.toEqual(
    catalogAnswer(files[catalogPath], revision),
  );
  expect(asked()).toMatchObject([
    { kind: "listing", path: doneDirectory },
    { kind: "content", path: catalogPath },
  ]);
}

test("answers an empty catalog for a pin publishing no Done records", async () => {
  const stale = publishedDone({ doneRecords: doneRecords("gone", 2) });
  const { verify, repository } = await publish(
    publishedDone({ files: { [catalogPath]: stale[catalogPath] ?? "" } }),
  );
  const empty = `${JSON.stringify({ schemaVersion: 1, records: [], unreadable: [] }, null, 2)}\n`;
  for (const name of ["earlier", "published"] as const) {
    await verify(name);
    const pin = repository.revisions[name];
    await expect(read(openDough, pin)).resolves.toEqual(
      catalogAnswer(empty, pin),
    );
  }
  expect(asked().map(({ kind }) => kind)).toEqual(["listing", "listing"]);
});

const records = doneRecords("gap", 3);
const changedRecord = identityOf("gap", 1);
const unlistedRecord = "SEED-300#unlisted";
const priorCatalog = publishedDone({ doneRecords: records })[catalogPath] ?? "";
const changed = makeMe.aDoneRecord
  .with({
    identity: changedRecord,
    title: "Rewritten by an older writer",
    completedAt: "2026-10-01T01:00:00.000Z",
  })
  .please();
const unlisted = makeMe.aDoneRecord
  .with({
    identity: unlistedRecord,
    title: "Completed by an older writer",
    completedAt: "2026-10-03T00:00:00.000Z",
  })
  .please();
const withCatalog = (text: string, done = records) =>
  publishedDone({ doneRecords: done, files: { [catalogPath]: text } });
const rewritten = records.map((record) =>
  record.identity === changedRecord ? changed : record,
);

test.each([
  [
    "a missing catalog",
    publishedDone({ doneRecords: records, remove: [catalogPath] }),
    "done catalog is not published beside the 3 done records",
  ],
  [
    "a catalog with an earlier blob",
    withCatalog(priorCatalog, rewritten),
    `done catalog describes an earlier ${doneRecordPath(changedRecord)}`,
  ],
  [
    "a catalog missing a published record",
    withCatalog(priorCatalog, [...records, unlisted]),
    `done catalog does not list ${doneRecordPath(unlistedRecord)}`,
  ],
  ["a non-JSON catalog", withCatalog("{ not json"), "done catalog is not JSON"],
  [
    "a catalog in an unsupported format",
    withCatalog('{ "schemaVersion": 2, "records": [], "unreadable": [] }\n'),
    "done catalog schemaVersion must be 1",
  ],
] as const)(
  "reports a gap for %s and reads no record body",
  async (...[, files, problem]) => {
    const { revision, verify } = await publish(files);
    await verify("published");
    await expect(read(openDough, revision)).resolves.toEqual({
      kind: "answered",
      answer: { revision, gap: problem },
    });
    await expect(
      read(openDough, revision, [fileOf(identityOf("gap", 0))]),
    ).resolves.toEqual({
      kind: "refused",
      status: 404,
      message: `The done catalog at this revision lists no record to read: ${problem}.`,
    });
    expect(
      asked().filter(
        (request) => request.kind === "content" && request.path !== catalogPath,
      ),
    ).toEqual([]);
  },
);

test("refuses a name an agreeing catalog omits even beside a listed name", async () => {
  const files = publishedDone({ doneRecords: doneRecords("unlisted", 2) });
  const { revision, verify } = await publish(files);
  await verify("published");
  await expectAgreedCatalog(files, revision);
  upstream.mockClear();
  const listed = fileOf(identityOf("unlisted", 0));
  for (const named of [
    ["SEED-999_unlisted.json"],
    [listed, "SEED-999_x.json"],
  ]) {
    await expect(read(openDough, revision, named)).resolves.toEqual({
      kind: "refused",
      status: 404,
      message:
        "That done record is not listed by the done catalog at this revision.",
    });
  }
  expect(upstream).not.toHaveBeenCalled();
});

test("returns the agreed catalog bytes and order without reading record bodies", async () => {
  const named = doneRecords("named", 12);
  const files = publishedDone({ doneRecords: named });
  const { revision, verify } = await publish(files);
  await verify("published");
  await expectAgreedCatalog(files, revision);
  const catalog = catalogOf(files);
  expect(catalog.records.map(({ identity }) => identity)).toEqual(
    named.map(({ identity }) => identity).reverse(),
  );
});

test("keeps an unreadable published record listed at its blob", async () => {
  const file = "SEED-200_malformed.json";
  const path = `${doneDirectory}/${file}`;
  const files = publishedDone({
    doneRecords: doneRecords("malformed", 2),
    files: { [path]: '{"schemaVersion":2}\n' },
  });
  const { revision, verify } = await publish(files);
  await verify("published");
  await expectAgreedCatalog(files, revision);
  const catalog = catalogOf(files);
  expect(catalog.unreadable.map(({ fileName }) => fileName)).toEqual([file]);
});

test("isolates catalog evidence by project even at the same pin", async () => {
  const files = publishedDone({ doneRecords: doneRecords("ours", 2) });
  const { repository, home, revision, verify, signal } = await publish(files);
  await verify("published");
  routeOriginThroughHome(home, repository.origin, otherProject.repository);
  await expect(
    verifiedOriginTrunk(otherProject, pinned, signal),
  ).resolves.toMatchObject({ kind: "verified", revision });
  for (const project of [openDough, otherProject]) {
    await expect(read(project, revision)).resolves.toEqual(
      catalogAnswer(files[catalogPath], revision),
    );
  }
  expect(asked()).toMatchObject(
    [openDough, otherProject].flatMap(({ repository }) => [
      { kind: "listing", repository, revision, path: doneDirectory },
      { kind: "content", repository, revision, path: catalogPath },
    ]),
  );
});
