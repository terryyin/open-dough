// The server's Board read and Taken Review routes, mounted from one
// `localBoundaries()` list, share that mount's one origin check: with trunk
// fixed and the published story branch advancing, two Board readers and a
// Taken Review see one advertisement, the changed branch's transfer and the
// same head. A later file read uses that head's local objects.
import { once } from "node:events";
import { renameSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import {
  boundaryMiddlewareChain,
  installBoundary,
} from "../../server/localBoundary.ts";
import { localBoundaries } from "../../server/localBoundaries.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import {
  storyReviewEndpoint,
  storyReviewFileEndpoint,
} from "../../src/storyReviewContract.ts";
import { mountedBoundaries } from "../../test-support/support/mountedDashboardServer.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { branch, git } from "../../test-support/support/storyReviewWorktree.ts";
import { publishedTakenBranchWithFile } from "../../test-support/support/takenBranchContributionHistory.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  commitStoryFile,
  publishBranch,
  takenStoryReader,
} from "../support/takenStoryReader.ts";
import {
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "../support/heldUploadPack.ts";

async function mountedServer() {
  const middlewares = boundaryMiddlewareChain();
  const http = createServer((req, res) => {
    middlewares.handle(req, res);
  });
  const installed = mountedBoundaries(localBoundaries()).map(({ install }) =>
    installBoundary(install, middlewares, http),
  );
  await Promise.all(installed.map(({ ready }) => ready));
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  onTestFinished(async () => {
    for (const { close } of installed.reverse()) await close();
    http.close();
    await once(http, "close");
  });
  const { port } = http.address() as AddressInfo;
  const origin = `http://127.0.0.1:${String(port)}`;
  const get = (path: string, query: Record<string, string>) =>
    rawRequest({
      url: `${origin}${path}?${new URLSearchParams(query)}`,
      headers: { Origin: origin },
    });
  return { get };
}

type OpenedTaken = {
  readonly kind: string;
  readonly head?: string;
  readonly baseline: string;
  readonly tree: string;
  readonly explanation?: string;
  readonly syncFailure?: { problem: string; lastSyncedAt?: string };
};

const path = "guides/shared.txt";
const watchedHistory = publishedTakenBranchWithFile(path, "first\n").please();
beforeAll(() => prepareRepository(watchedHistory));

// A published Taken branch the Board already watches: the first Board read
// probes and fetches trunk, then probes and fetches the branch. Upload-pack
// calls from `heldFrom` on are held until released.
async function watchedTakenStory(heldFrom = 5) {
  const story = await takenStoryReader(watchedHistory);
  const first = story.revisions["first story file"];
  const source = knownSource(story.subject.source);
  const review = story.reviewRepository();
  const pack = heldUploadPack(story.fixture, review, story.origin, {
    heldFrom,
  });
  const server = await mountedServer();
  const board = (fresh: boolean) =>
    server.get("/__authenticated-read", {
      source: story.subject.source,
      ...(fresh ? { fresh: "1" } : {}),
    });
  const openTaken = async () => {
    const opened = await server.get(storyReviewEndpoint, {
      ...story.subject,
      taken: "true",
    });
    expect(opened.status).toBe(200);
    return JSON.parse(opened.body) as OpenedTaken;
  };
  const confirmed = () => boardConfirmation(review, source.ref);
  expect((await board(true)).status).toBe(200);
  expect(pack.calls()).toBe(4);
  return {
    story,
    path,
    first,
    pack,
    server,
    board,
    openTaken,
    confirmed,
  };
}

test("two Board readers and a Taken Review share one check of the advancing branch, and a file read stays local", async () => {
  const { story, path, pack, server, board, openTaken, confirmed } =
    await watchedTakenStory();
  const later = commitStoryFile(story.writer, path, "later\n");
  publishBranch(story.writer);

  const held = readUntilClosed(pack.heldFifo);
  const first = board(true);
  await expect(held).resolves.toBe("held\n");
  const second = board(false);
  const taken = openTaken();
  await signalFifo(pack.releaseFifo, true);

  expect((await first).status).toBe(200);
  expect((await second).status).toBe(200);
  const answered = await taken;
  expect(answered).toMatchObject({ kind: "published-taken", head: later });
  expect(await confirmed()).toMatchObject({
    branches: expect.arrayContaining([{ branch, head: later }]) as unknown,
  });
  // One advertisement and the changed branch's transfer.
  expect(pack.calls()).toBe(6);

  const recording = stubRemoteRequestRecording(story.home);
  renameSync(story.origin, `${story.origin}-moved`);
  const file = await server.get(storyReviewFileEndpoint, {
    ...story.subject,
    publishedHead: later,
    baseline: answered.baseline,
    tree: answered.tree,
    path,
  });
  expect(file.status).toBe(200);
  expect(file.body).toContain("+later");
  expect(recording.requests()).toEqual([]);
});

test("a branch that moves during the shared transfer leaves the Taken Review on its former head and confirmation time, with a notice naming that branch", async () => {
  const { story, path, first, pack, board, openTaken, confirmed } =
    await watchedTakenStory();
  const former = await confirmed();
  commitStoryFile(story.writer, path, "racing\n");
  publishBranch(story.writer);

  const held = readUntilClosed(pack.heldFifo);
  const racing = board(true);
  await expect(held).resolves.toBe("held\n");
  const taken = openTaken();
  commitStoryFile(story.writer, path, "later\n");
  publishBranch(story.writer);
  await signalFifo(pack.releaseFifo, true);

  expect((await racing).status).toBe(502);
  await expect(taken).resolves.toMatchObject({
    kind: "published-taken",
    head: first,
    syncFailure: {
      problem: `origin's ${branch} could not be verified`,
      lastSyncedAt: former?.confirmedAt,
    },
  });
  await expect(confirmed()).resolves.toEqual(former);
});

test("a deleted branch is a confirmed absence: the Taken Review shows its gap with no sync notice", async () => {
  const { story, board, openTaken, confirmed } = await watchedTakenStory(
    Number.MAX_SAFE_INTEGER,
  );
  git(story.writer, "push", "--quiet", "origin", `:refs/heads/${branch}`);

  expect((await board(true)).status).toBe(200);
  expect(await confirmed()).toMatchObject({
    branches: expect.arrayContaining([{ branch, head: null }]) as unknown,
  });
  const opened = await openTaken();
  expect(opened).toEqual({
    kind: "unavailable",
    explanation: `The recorded story branch ${branch} is no longer published on origin.`,
  });
});
