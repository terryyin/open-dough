import { chmodSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { performAdditionRead } from "../../server/additionRead.ts";
import { runGh } from "../../server/ghRead.ts";
import { verifiedTrunk } from "../../server/performedRefRead.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { madeCommitAnswer } from "../../test-support/pathHistoryAnswers.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { parseRequest } from "../../test-support/support/ghRequest.ts";
import {
  akiho,
  maki,
  profileAllocationHistory,
  rina,
  sola,
  yui,
} from "./profileAllocationHistory.ts";

vi.mock(import("../../server/ghRead.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource.openDough.please();
const upstream = vi.mocked(runGh);
let verification: Awaited<ReturnType<typeof opened>>;
let verified: string | undefined;
beforeAll(() => prepareRepository(profileAllocationHistory));

function pin(name: string): string {
  const sha = verification.repository.revisions[name];
  if (sha === undefined) throw new Error(`No publication named ${name}`);
  return sha;
}

beforeEach(async () => {
  verification = await opened(profileAllocationHistory, source);
  verified = undefined;
  upstream.mockReset().mockImplementation((args) => {
    const request = parseRequest(args);
    if (!("repository" in request) || request.repository !== source.repository)
      throw new Error(`Unexpected GitHub request: ${args.join(" ")}`);
    if (request.kind === "commit") {
      const { sha } = request;
      const account =
        sha === pin("allocated")
          ? {
              login: "current-allocator",
              avatarUrl: "https://avatars.githubusercontent.com/u/1",
            }
          : {};
      return Promise.resolve(
        madeCommitAnswer({
          sha,
          committer: "Provider-only name",
          committedAt: new Date("2000-01-01T00:00:00Z"),
          files: [],
          ...account,
        }).body,
      );
    }
    throw new Error(`Unexpected GitHub request: ${args.join(" ")}`);
  });
});

async function verify(publication: string) {
  const revision = pin(publication);
  if (verified !== revision) {
    const trunk = verifiedTrunk(await verification.read(publication));
    expect(trunk.revision).toBe(revision);
    verified = revision;
  }
  return revision;
}

async function readAt(path: string, publication = "pinned") {
  const { pinned, signal } = verification;
  const revision = await verify(publication);
  const read = parseRequestedRead(
    new URLSearchParams({ revision, path, committed: "added" }),
  );
  if (read.kind !== "addition-at") throw new Error("Expected an addition read");
  return performAdditionRead(pinned, source, read, signal);
}

const requests = () => upstream.mock.calls.map(([args]) => parseRequest(args));
const commits = () =>
  requests().flatMap((request) =>
    request.kind === "commit" ? [request.sha] : [],
  );
const answered = (revision: string, path: string, added: unknown) => ({
  kind: "answered",
  answer: { revision, path, added },
});
const credit = () => ({
  commit: pin("allocated"),
  committerName: "Current Allocator",
  committedAt: "2026-09-23T08:30:00.000Z",
  login: "current-allocator",
});

test("attributes a listed profile to its current allocation at the selected pin", async () => {
  const revision = await verify("pinned");
  const remote = stubRemoteRequestRecording(verification.home);
  const reply = answered(revision, yui, credit());
  const coldStarted = performance.now();
  await expect(readAt(yui)).resolves.toEqual(reply);
  const coldMs = performance.now() - coldStarted;
  expect(requests()).toMatchObject([{ kind: "commit", sha: pin("allocated") }]);
  expect(remote.requests()).toEqual([]);
  upstream.mockClear();
  const warmStarted = performance.now();
  await expect(readAt(yui)).resolves.toEqual(reply);
  const warmMs = performance.now() - warmStarted;
  expect(upstream).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual([]);
  console.info(
    `Allocation read cold ${coldMs.toFixed(2)} ms, warm ${warmMs.toFixed(2)} ms`,
  );
});

test("credits the addition time when the local committer name is blank and GitHub names no account", async () => {
  const revision = pin("pinned");
  await expect(readAt(akiho)).resolves.toEqual(
    answered(revision, akiho, {
      commit: revision,
      committerName: null,
      committedAt: "2026-09-24T08:30:00.000Z",
      login: null,
    }),
  );
});

test("refuses a profile absent at the pin before asking about its history", async () => {
  await expect(readAt(yui, "vacated")).resolves.toEqual({
    kind: "refused",
    status: 404,
    message: "That path is not reachable from this source revision.",
  });
  expect(upstream).not.toHaveBeenCalled();
});

test("finds the addition beyond ten modifications", async () => {
  const revision = pin("edit-11");
  await expect(readAt(rina, "edit-11")).resolves.toEqual(
    answered(revision, rina, {
      commit: pin("readded"),
      committerName: "Replacement Allocator",
      committedAt: "2026-09-23T08:30:00.000Z",
      login: null,
    }),
  );
  expect(commits()).toEqual([pin("readded")]);
});

test("a rename into the listed profile stops the allocation walk", async () => {
  await expect(readAt(maki)).resolves.toEqual(
    answered(pin("pinned"), maki, null),
  );
  expect(upstream).not.toHaveBeenCalled();
});

test("a merge naming no status for the listed profile stops the allocation walk", async () => {
  await expect(readAt(rina, "merged")).resolves.toEqual(
    answered(pin("merged"), rina, null),
  );
  expect(upstream).not.toHaveBeenCalled();
});

test("the identical profile re-added at a later pin credits the replacement allocation", async () => {
  const previous = await readAt(rina, "pinned");
  expect(previous).toMatchObject(
    answered(pin("pinned"), rina, {
      commit: pin("older"),
      committerName: "Older Allocator",
      committedAt: "2026-09-22T08:30:00.000Z",
      login: null,
    }),
  );
  upstream.mockClear();
  await expect(readAt(rina, "readded")).resolves.toMatchObject(
    answered(pin("readded"), rina, {
      commit: pin("readded"),
      committerName: "Replacement Allocator",
      committedAt: "2026-09-23T08:30:00.000Z",
      login: null,
    }),
  );
  expect(commits()).toEqual([pin("readded")]);
});

test("fetches a shared addition commit once for two profiles", async () => {
  const revision = pin("pinned");
  await expect(readAt(sola)).resolves.toEqual(
    answered(revision, sola, credit()),
  );
  await expect(readAt(yui)).resolves.toEqual(answered(revision, yui, credit()));
  expect(commits()).toEqual([pin("allocated")]);
});

test("an unreadable local allocation fails without a provider fallback", async () => {
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  await verify("pinned");
  const olderCommit = pin("older");
  const object = path.join(
    reviewRepositoryPath(source),
    "objects",
    olderCommit.slice(0, 2),
    olderCommit.slice(2),
  );
  chmodSync(object, 0o600);
  writeFileSync(object, "Corrupt loose object");
  const remote = stubRemoteRequestRecording(verification.home);

  await expect(readAt(rina)).rejects.toMatchObject({ kind: "unavailable" });
  expect(upstream).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual([]);
});
