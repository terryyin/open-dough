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

const source = makeMe.aPublishedSource.openDough.please();
const settingsPath = ".planning/open-dough.json";
const selectedPath = "checks/sample.spec.ts";
const fileText = "export const selected = true;\n";

function settingsFor(directory: string) {
  return intentSettingsText(
    makeMe.intentSettings
      .withLocations(
        makeMe.anIntentLocation
          .at(directory)
          .ofKind("typescript", ["**/*.spec.ts"])
          .please(),
      )
      .please(),
  );
}

const files = {
  [settingsPath]: settingsFor("checks"),
  [selectedPath]: fileText,
  "checks/notes.ts": "export const notes = true;\n",
};
const boardPin = makeMe.aRepository
  .withRevision("boardPin", { files })
  .please();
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

function readFile(revision: string, file = selectedPath) {
  return readAt(server, {
    source: source.id,
    query: `&revision=${revision}&path=${encodeURIComponent(file)}`,
  });
}

test("reads exact text and selection at an older published pin without a backlog, using one cold fetch", async () => {
  const laterFiles = {
    [settingsPath]: settingsFor("later"),
    [selectedPath]: "export const selected = false;\n",
  };
  const history = await materializeRepository(
    makeMe.aRepository
      .withRevision("earlier", { backlog: null, files })
      .withRevision("later", { files: laterFiles })
      .please(),
  );
  onTestFinished(history.cleanup);
  const { earlier, later } = history.revisions;
  server.github.serve(
    everyRepository,
    publishes({}, { origin: history.origin, revision: later }),
  );

  const start = performance.now();
  const cold = await readFile(earlier);
  const coldMs = performance.now() - start;
  expect(cold.status).toBe(200);
  expect(JSON.parse(cold.body)).toEqual({
    revision: earlier,
    path: selectedPath,
    text: fileText,
  });
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);

  const repeat = performance.now();
  const warm = await readFile(earlier);
  const warmMs = performance.now() - repeat;
  expect(warm.status).toBe(200);
  expect(warm.body).toBe(cold.body);
  expect(remote.requests().map(({ command }) => command)).toEqual(["fetch"]);
  expect(server.github.calls).toEqual([]);
  console.info(
    `Intent file-at: cold ${coldMs.toFixed(2)} ms, 0 GitHub calls, 1 remote Git operation. Warm ${warmMs.toFixed(2)} ms, 0 GitHub calls, 0 remote Git operations.`,
  );
});

test("a Board-confirmed pin distinguishes selected text, an unselected path, and a missing selected path", async () => {
  const publication = publishes({ files: describedFiles(boardPin) });
  const { revision } = publication;
  server.github.serve(everyRepository, publication);
  await verifyPublishedBacklog(server, revision);
  const remoteBefore = remote.requests().length;
  const githubBefore = server.github.calls.length;

  const selected = await readFile(revision);
  expect(selected.status).toBe(200);
  expect(JSON.parse(selected.body)).toEqual({
    revision,
    path: selectedPath,
    text: fileText,
  });
  const unselected = await readFile(revision, "checks/notes.ts");
  expect(unselected.status).toBe(404);
  expect(JSON.parse(unselected.body)).toEqual({
    error: "That path is not reachable from this source revision.",
  });
  const missing = await readFile(revision, "checks/missing.spec.ts");
  expect(missing.status).toBe(404);
  expect(JSON.parse(missing.body)).toEqual({
    error: "Published record not found at this revision.",
  });
  expect(remote.requests().slice(remoteBefore)).toEqual([]);
  expect(server.github.calls.slice(githubBefore)).toEqual([]);
});

test.each([settingsPath, selectedPath])(
  "reports unavailable Git data when %s is unreadable",
  async (file) => {
    const publication = publishes({ files: describedFiles(boardPin) });
    const { revision } = publication;
    server.github.serve(everyRepository, publication);
    await verifyPublishedBacklog(server, revision);
    const remoteBefore = remote.requests().length;
    const githubBefore = server.github.calls.length;
    const repository = reviewRepositoryPath(source);
    const oid = git(repository, "rev-parse", `${revision}:${file}`);
    const blob = path.join(
      repository,
      "objects",
      oid.slice(0, 2),
      oid.slice(2),
    );
    const original = readFileSync(blob);
    chmodSync(blob, 0o600);
    writeFileSync(blob, "Corrupt loose object");
    try {
      const unreadable = await readFile(revision);
      expect(unreadable.status).toBe(502);
      const { error } = JSON.parse(unreadable.body) as { error: unknown };
      expect(error).toMatch(/Local Git could not read .*Review repository\./);
    } finally {
      writeFileSync(blob, original);
    }

    const recovered = await readFile(revision);
    expect(recovered.status).toBe(200);
    expect(JSON.parse(recovered.body)).toEqual({
      revision,
      path: selectedPath,
      text: fileText,
    });
    expect(remote.requests().slice(remoteBefore)).toEqual([]);
    expect(server.github.calls.slice(githubBefore)).toEqual([]);
  },
);

test("refuses a locally present selected file whose pin the published target excludes", async () => {
  const history = await materializeRepository(
    makeMe.aRepository
      .withRevision("published")
      .withWorkspace("private", { from: "published" })
      .withUnpublishedRevision("excludedFile", { files })
      .please(),
  );
  onTestFinished(history.cleanup);
  const { published, excludedFile: revision } = history.revisions;
  server.github.serve(
    everyRepository,
    publishes({}, { origin: history.origin, revision: published }),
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
  const remoteBefore = remote.requests().length;
  const githubBefore = server.github.calls.length;

  const refused = await readFile(revision);
  expect(refused.status).toBe(409);
  expect(JSON.parse(refused.body)).toEqual({
    error: "That revision is not published on this project's target.",
  });
  expect(
    remote
      .requests()
      .slice(remoteBefore)
      .map(({ command }) => command),
  ).toEqual(["fetch"]);
  expect(server.github.calls.slice(githubBefore)).toEqual([]);
});
