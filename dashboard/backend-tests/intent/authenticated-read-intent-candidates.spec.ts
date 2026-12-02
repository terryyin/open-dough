// The authenticated candidates read uses the fixed record in an admitted
// published Git tree.
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  afterEach,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { testOptimizationCandidatesPath } from "../../src/testOptimizationCandidatesPath.ts";
import { describedFiles } from "../../test-support/describedRevisions.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  readAt,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";
import { git } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

const source = makeMe.aPublishedSource.openDough.please();
const recordText = makeMe.aTestOptimizationCandidatesRecord.please();
const candidateFiles = { [testOptimizationCandidatesPath]: recordText };

type Boundary = Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Boundary & { readonly baseURL: string };
let remote: ReturnType<typeof stubRemoteRequestRecording>;

beforeEach(async () => {
  const boundary = await startInProcessAuthenticatedRead({
    extraEnv: () => ({
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "fetch.unpackLimit",
      GIT_CONFIG_VALUE_0: "10000",
    }),
  });
  server = { ...boundary, baseURL: boundary.origin };
  remote = stubRemoteRequestRecording(boundary.tempRoot);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await server.close();
});

function readCandidates(revision: string) {
  return readAt(server, {
    source: source.id,
    query: `&revision=${revision}&intent=test-optimization-candidates`,
  });
}

function publishedCandidates() {
  const description = makeMe.aRepository
    .withRevision("candidates", { files: candidateFiles })
    .please();
  const publication = publishes({ files: describedFiles(description) });
  server.github.serve(everyRepository, publication);
  return publication.revision;
}

test("reads the exact record at an older published pin after one cold fetch", async () => {
  const laterText = makeMe.aTestOptimizationCandidatesRecord
    .live()
    .candidate("later-candidate", "checks/later.test.ts")
    .please();
  const history = await materializeRepository(
    makeMe.aRepository
      .withRevision("earlier", {
        files: candidateFiles,
      })
      .withRevision("later", {
        files: { [testOptimizationCandidatesPath]: laterText },
      })
      .please(),
  );
  onTestFinished(history.cleanup);
  const { earlier, later } = history.revisions;
  server.github.serve(
    everyRepository,
    publishes({}, { origin: history.origin, revision: later }),
  );

  const started = performance.now();
  const cold = await readCandidates(earlier);
  const coldMs = performance.now() - started;
  expect(cold.status).toBe(200);
  expect(JSON.parse(cold.body)).toEqual({
    revision: earlier,
    candidates: recordText,
  });
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);

  const warmStarted = performance.now();
  const warm = await readCandidates(earlier);
  const warmMs = performance.now() - warmStarted;
  expect(warm.status).toBe(200);
  expect(warm.body).toBe(cold.body);
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);
  expect(server.github.calls).toEqual([]);
  console.info(
    `Intent candidates: cold ${coldMs.toFixed(2)} ms, 0 GitHub calls, 1 remote Git operation. Warm ${warmMs.toFixed(2)} ms, 0 GitHub calls, 0 remote Git operations.`,
  );
});

test("reads a Board-confirmed pin without a Review fetch", async () => {
  const revision = publishedCandidates();
  await verifyPublishedBacklog(server, revision);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = server.github.calls.length;

  const response = await readCandidates(revision);

  expect(response.status).toBe(200);
  expect(JSON.parse(response.body)).toEqual({
    revision,
    candidates: recordText,
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("answers absent when the published tree has no candidates record", async () => {
  const published = publishes({
    files: describedFiles(
      makeMe.aRepository.withRevision("withoutCandidates").please(),
    ),
  });
  const { revision } = published;
  server.github.serve(everyRepository, published);

  const response = await readCandidates(revision);

  expect(response.status).toBe(200);
  expect(JSON.parse(response.body)).toEqual({ revision, candidates: null });
  expect(server.github.calls).toEqual([]);
});

test("classifies a corrupt local candidates blob and rereads it after repair", async () => {
  const revision = publishedCandidates();
  await verifyPublishedBacklog(server, revision);
  const repository = reviewRepositoryPath(source);
  const oid = git(
    repository,
    "rev-parse",
    `${revision}:${testOptimizationCandidatesPath}`,
  );
  const objectDirectory = path.join(repository, "objects", oid.slice(0, 2));
  const objectFile = path.join(objectDirectory, oid.slice(2));
  const original = readFileSync(objectFile);
  chmodSync(objectFile, 0o600);
  writeFileSync(objectFile, "Corrupt loose object");
  const firstOperation = remote.requests().length;
  const firstGitHubCall = server.github.calls.length;

  try {
    const response = await readCandidates(revision);
    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      revision,
      candidates: null,
      candidatesProblem: "unreadable",
      recovery: "transient",
    });
  } finally {
    writeFileSync(objectFile, original);
  }

  const recovered = await readCandidates(revision);
  expect(recovered.status).toBe(200);
  expect(JSON.parse(recovered.body)).toEqual({
    revision,
    candidates: recordText,
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("refuses a locally present pin that the published target excludes", async () => {
  const history = await materializeRepository(
    makeMe.aRepository
      .withRevision("published")
      .withWorkspace("private", { from: "published" })
      .withUnpublishedRevision("excludedCandidates", { files: candidateFiles })
      .please(),
  );
  onTestFinished(history.cleanup);
  const { origin } = history;
  const { published, excludedCandidates: revision } = history.revisions;
  server.github.serve(
    everyRepository,
    publishes({}, { origin, revision: published }),
  );
  await verifyPublishedBacklog(server, published);
  git(
    reviewRepositoryPath(source),
    "fetch",
    "--quiet",
    "--no-write-fetch-head",
    history.integration,
    revision,
  );
  const firstOperation = remote.requests().length;
  const firstGitHubCall = server.github.calls.length;

  const response = await readCandidates(revision);

  expect(response.status).toBe(409);
  expect(JSON.parse(response.body)).toEqual({
    error: "That revision is not published on this project's target.",
  });
  expect(remote.requests().slice(firstOperation)).toMatchObject([
    { command: "fetch" },
  ]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("refuses a supplied path, unpinned or unknown Intent reads, and mixed selectors", async () => {
  const revision = "a".repeat(40);
  const read = (query: string) => readAt(server, { source: source.id, query });
  const candidates = "&intent=test-optimization-candidates";
  const pinned = `&revision=${revision}${candidates}`;
  const refusal =
    "A Test Optimization Candidates read names only a pinned revision.";

  for (const extra of ["&path=notes.md", "&committed=last"]) {
    const response = await read(`${pinned}${extra}`);
    expect(response.status).toBe(400);
    expect(response.body).toContain(refusal);
  }
  expect((await read(candidates)).status).toBe(400);
  const unknown = await read(`&revision=${revision}&intent=something-else`);
  expect(unknown.status).toBe(400);
  expect(unknown.body).toContain(
    "An Intent read names only a pinned revision and a known Intent request.",
  );
  expect(remote.requests()).toEqual([]);
  expect(server.github.calls).toEqual([]);
});
