// The authenticated locations boundary admits a published Git pin and reads
// settings and subtrees from that pin's local objects.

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
import { describedFiles } from "../../test-support/describedRevisions.ts";
import {
  featurePath,
  featureText,
  settings,
  settingsPath,
} from "../../test-support/intentLocationsBoundaryFixtures.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { intentSettingsText } from "../../test-support/support/intentSettingsFile.ts";
import {
  readAt,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";
import { git } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

type Boundary = Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Boundary & { readonly baseURL: string };
let remote: ReturnType<typeof stubRemoteRequestRecording>;

const source = makeMe.aPublishedSource.openDough.please();
const location = "e2e_test/features";
const locationFiles = {
  [settingsPath]: intentSettingsText(settings),
  [featurePath]: featureText,
};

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

function publishedLocations() {
  const description = makeMe.aRepository
    .withRevision("locations", { files: locationFiles })
    .please();
  const publication = publishes({ files: describedFiles(description) });
  server.github.serve(everyRepository, publication);
  return publication.revision;
}

function readLocations(revision: string) {
  return readAt(server, {
    source: source.id,
    query: `&revision=${revision}&intent=locations`,
  });
}

function damageObject(revision: string, objectPath: string) {
  const repository = reviewRepositoryPath(source);
  const oid = git(repository, "rev-parse", `${revision}:${objectPath}`);
  const objectDirectory = path.join(repository, "objects", oid.slice(0, 2));
  const objectFile = path.join(objectDirectory, oid.slice(2));
  const original = readFileSync(objectFile);
  chmodSync(objectFile, 0o600);
  writeFileSync(objectFile, "Corrupt loose object");
  return () => {
    writeFileSync(objectFile, original);
  };
}

test("a cold locations read fetches the published target and a warm read stays local", async () => {
  const revision = publishedLocations();

  const started = performance.now();
  const cold = await readLocations(revision);
  const coldMs = performance.now() - started;

  expect(cold.status).toBe(200);
  expect(JSON.parse(cold.body)).toEqual({
    revision,
    locations: [{ path: location, kind: "gherkin", files: [featurePath] }],
  });
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);

  const warmStarted = performance.now();
  const warm = await readLocations(revision);
  const warmMs = performance.now() - warmStarted;
  expect(warm.status).toBe(200);
  expect(warm.body).toBe(cold.body);
  expect(remote.requests()).toHaveLength(1);
  expect(server.github.calls).toEqual([]);
  console.info(
    `Intent locations: cold ${coldMs.toFixed(2)} ms, 0 GitHub calls, 1 remote Git operation. Warm ${warmMs.toFixed(2)} ms, 0 GitHub calls, 0 remote Git operations.`,
  );
});

test("a confirmed Board pin lists its exact location without a target sync", async () => {
  const revision = publishedLocations();
  await verifyPublishedBacklog(server, revision);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = server.github.calls.length;

  const response = await readLocations(revision);

  expect(response.status).toBe(200);
  expect(JSON.parse(response.body)).toEqual({
    revision,
    locations: [{ path: location, kind: "gherkin", files: [featurePath] }],
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("refuses a locally present revision that the fetched target excludes", async () => {
  const history = await materializeRepository(
    makeMe.aRepository
      .withRevision("published")
      .withWorkspace("private", { from: "published" })
      .withUnpublishedRevision("excludedLocations", { files: locationFiles })
      .please(),
  );
  onTestFinished(history.cleanup);
  const { origin } = history;
  const { published, excludedLocations: revision } = history.revisions;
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

  const response = await readLocations(revision);

  expect(response.status).toBe(409);
  expect(JSON.parse(response.body)).toEqual({
    error: "That revision is not published on this project's target.",
  });
  expect(remote.requests().slice(firstOperation)).toMatchObject([
    { command: "fetch" },
  ]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test.each([
  { state: "absent", files: {}, problem: {} },
  {
    state: "malformed",
    files: { [settingsPath]: "{not json\n" },
    problem: { settingsProblem: "malformed" },
  },
] as const)(
  "answers $state settings distinctly",
  async ({ state, files, problem }) => {
    const published = publishes({
      files: describedFiles(
        makeMe.aRepository.withRevision(state, { files }).please(),
      ),
    });
    const { revision } = published;
    server.github.serve(everyRepository, published);

    const response = await readLocations(revision);

    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      revision,
      locations: null,
      ...problem,
    });
    expect(server.github.calls).toEqual([]);
  },
);

test("classifies corrupt settings as unreadable and rereads the repaired object", async () => {
  const revision = publishedLocations();
  await verifyPublishedBacklog(server, revision);
  const restore = damageObject(revision, settingsPath);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = server.github.calls.length;

  const response = await readLocations(revision);

  expect(response.status).toBe(200);
  expect(JSON.parse(response.body)).toEqual({
    revision,
    locations: null,
    settingsProblem: "unreadable",
    recovery: "transient",
  });
  restore();
  const recovered = await readLocations(revision);
  expect(recovered.status).toBe(200);
  expect(JSON.parse(recovered.body)).toEqual({
    revision,
    locations: [{ path: location, kind: "gherkin", files: [featurePath] }],
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("a corrupt configured subtree fails the locations read with its own path context", async () => {
  const revision = publishedLocations();
  await verifyPublishedBacklog(server, revision);
  damageObject(revision, location);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = server.github.calls.length;

  const response = await readLocations(revision);

  expect(response.status).toBe(502);
  expect(JSON.parse(response.body)).toEqual({
    error: `Local Git could not read ${location} at ${revision} from the Review repository.`,
    recovery: "transient",
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(server.github.calls.slice(firstGitHubCall)).toEqual([]);
});
