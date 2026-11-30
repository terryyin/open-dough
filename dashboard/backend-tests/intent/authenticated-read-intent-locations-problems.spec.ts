// The authenticated locations boundary admits a published Git pin and reads
// settings and subtrees from that pin's local objects.

import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import {
  backlog,
  featurePath,
  featureText,
  knownSourceId,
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

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Parameters<typeof verifyPublishedBacklog>[0];
let remote: ReturnType<typeof stubRemoteRequestRecording>;

const source = makeMe.aPublishedSource.openDough.please();
const location = "e2e_test/features";

beforeEach(async () => {
  boundary = await startInProcessAuthenticatedRead({
    extraEnv: () => ({
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "fetch.unpackLimit",
      GIT_CONFIG_VALUE_0: "10000",
    }),
  });
  server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
  remote = stubRemoteRequestRecording(boundary.tempRoot);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await boundary.close();
});

function publishedLocations() {
  return publishes({
    backlog,
    files: {
      [settingsPath]: intentSettingsText(settings),
      [featurePath]: featureText,
    },
  });
}

function readLocations(revision: string) {
  return readAt(server, {
    source: knownSourceId,
    query: `&revision=${revision}&intent=locations`,
  });
}

function damageObject(revision: string, objectPath: string) {
  const repository = reviewRepositoryPath(source);
  const oid = git(repository, "rev-parse", `${revision}:${objectPath}`);
  const objectFile = path.join(
    repository,
    "objects",
    oid.slice(0, 2),
    oid.slice(2),
  );
  const original = readFileSync(objectFile);
  chmodSync(objectFile, 0o600);
  writeFileSync(objectFile, "Corrupt loose object");
  return () => {
    writeFileSync(objectFile, original);
  };
}

test("a cold locations read fetches the published target and a warm read stays local", async () => {
  const published = publishedLocations();
  const { revision } = published;
  boundary.github.serve(everyRepository, published);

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
  expect(boundary.github.calls).toEqual([]);
  console.info(
    `Intent locations: cold ${coldMs.toFixed(2)} ms, 0 GitHub calls, 1 remote Git operation. Warm ${warmMs.toFixed(2)} ms, 0 GitHub calls, 0 remote Git operations.`,
  );
});

test("a confirmed Board pin lists its exact location without a target sync", async () => {
  const published = publishedLocations();
  const { revision } = published;
  boundary.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = boundary.github.calls.length;

  const response = await readLocations(revision);

  expect(response.status).toBe(200);
  expect(JSON.parse(response.body)).toEqual({
    revision,
    locations: [{ path: location, kind: "gherkin", files: [featurePath] }],
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(boundary.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("refuses a locally present revision that the fetched target excludes", async () => {
  const candidate = publishedLocations();
  const published = publishes({ backlog });
  boundary.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, published.revision);
  const { revision } = candidate;
  git(
    reviewRepositoryPath(source),
    "fetch",
    "--quiet",
    "--no-write-fetch-head",
    candidate.origin,
    revision,
  );
  const firstOperation = remote.requests().length;
  const firstGitHubCall = boundary.github.calls.length;

  const response = await readLocations(revision);

  expect(response.status).toBe(409);
  expect(JSON.parse(response.body)).toEqual({
    error: "That revision is not published on this project's target.",
  });
  expect(
    remote
      .requests()
      .slice(firstOperation)
      .map(({ command }) => command),
  ).toEqual(["fetch"]);
  expect(boundary.github.calls.slice(firstGitHubCall)).toEqual([]);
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
  async ({ files, problem }) => {
    const published = publishes({ backlog, files });
    const { revision } = published;
    boundary.github.serve(everyRepository, published);

    const response = await readLocations(revision);

    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      revision,
      locations: null,
      ...problem,
    });
    expect(boundary.github.calls).toEqual([]);
  },
);

test("classifies corrupt settings as unreadable and rereads the repaired object", async () => {
  const published = publishedLocations();
  const { revision } = published;
  boundary.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision);
  const restore = damageObject(revision, settingsPath);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = boundary.github.calls.length;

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
  expect(boundary.github.calls.slice(firstGitHubCall)).toEqual([]);
});

test("a corrupt configured subtree fails the locations read with its own path context", async () => {
  const published = publishedLocations();
  const { revision } = published;
  boundary.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision);
  damageObject(revision, location);
  const firstOperation = remote.requests().length;
  const firstGitHubCall = boundary.github.calls.length;

  const response = await readLocations(revision);

  expect(response.status).toBe(502);
  expect(JSON.parse(response.body)).toEqual({
    error: `Local Git could not read ${location} at ${revision} from the Review repository.`,
    recovery: "transient",
  });
  expect(remote.requests().slice(firstOperation)).toEqual([]);
  expect(boundary.github.calls.slice(firstGitHubCall)).toEqual([]);
});
