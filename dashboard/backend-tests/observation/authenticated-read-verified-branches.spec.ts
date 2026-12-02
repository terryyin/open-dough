// Watched branch confirmations follow verified Git
// (../../server/performedRevisionCheck.ts): a branch moving between
// advertisement and fetch, or a probe failing after a deletion, leaves the
// former confirmation; a later verified check records the later head or the
// confirmed absence at a new time. The origin's upload-pack is counted and,
// when asked, held (../support/heldUploadPack.ts). GitHub is never asked.

import { renameSync } from "node:fs";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RevisionFacts } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { BranchHeads } from "../../server/branchHeads.ts";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { runGh } from "../../server/ghRead.ts";
import { performVerifiedTrunkRead } from "../../server/performedRefRead.ts";
import { performHttpRevisionCheck } from "../../server/performedRevisionCheck.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import { sharedReadsFacts } from "../../test-support/support/sharedReads.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "../support/heldUploadPack.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

const branch = "story/one";

// Fresh revision checks through the production HTTP entry, with a real
// refresh whose reuse is zero so every check asks origin again.
async function watchedChecks<Name extends string>(
  description: Parameters<typeof opened<Name>>[0],
  heldFrom = Number.MAX_SAFE_INTEGER,
) {
  const { repository, source } = await opened(description);
  const review = reviewRepositoryPath(source);
  const pack = heldUploadPack(repository.fixture, review, repository.origin, {
    heldFrom,
  });
  const refresh = new ProjectRefresh({ reuseMs: () => 0 });
  const readers = {
    pinned: refresh.pinned,
    trunks: refresh.trunks,
    branches: new BranchHeads(),
  };
  const signal = new AbortController().signal;
  onTestFinished(async () => {
    await signalFifo(pack.releaseFifo, false);
    await refresh.close();
  });
  const check = (since: string, watch?: string) => {
    const request = parseRequestedRead(
      new URLSearchParams({
        since,
        fresh: "1",
        ...(watch === undefined ? {} : { watch }),
      }),
    );
    if (request.kind !== "revision-check")
      throw new Error(`Unexpected read: ${request.kind}`);
    return performHttpRevisionCheck(readers, source, request, signal);
  };
  const board = () =>
    performVerifiedTrunkRead(
      refresh.trunks,
      refresh.pinned,
      source,
      signal,
      {},
    );
  const confirmation = () => boardConfirmation(review, source.ref);
  return { repository, source, pack, check, board, confirmation };
}

// The typed failure the HTTP adapter reports as an unavailable published
// trunk; a rejected check answers no branches.
const unavailableOrigin = { reason: { kind: "unavailable", part: "origin" } };

const later = (
  current: { confirmedAt?: unknown } | undefined,
  former: typeof current,
) => String(current?.confirmedAt) > String(former?.confirmedAt);

test("a watched branch advancing between advertisement and fetch leaves the former branch and time confirmed", async () => {
  const { repository, source, pack, check, confirmation } = await watchedChecks(
    makeMe.aRepository
      .withRevision("trunk", sharedReadsFacts())
      .withRevision("first", { files: { "first.txt": "First" } })
      .withRevision("racing", { files: { "racing.txt": "Racing" } })
      .withRevision("later", { files: { "later.txt": "Later" } })
      .please(),
    5,
  );
  const { trunk, first, racing, later: laterHead } = repository.revisions;
  publishBranch(repository.origin, source.ref, trunk);
  publishBranch(repository.origin, branch, first);

  await expect(check(trunk)).resolves.toMatchObject({ kind: "answered" });
  const former = await confirmation();
  expect(former).toMatchObject({
    revision: trunk,
    confirmedAt: expect.any(String) as unknown,
    branches: expect.arrayContaining([{ branch, head: first }]) as unknown,
  });
  expect(pack.calls()).toBe(4); // Trunk probe/fetch and new branches probe/fetch.

  publishBranch(repository.origin, branch, racing);
  const held = readUntilClosed(pack.heldFifo);
  const pending = check(trunk);
  await expect(held).resolves.toBe("held\n");
  expect(await confirmation()).toEqual(former);
  publishBranch(repository.origin, branch, laterHead);
  await signalFifo(pack.releaseFifo, true);

  await expect(pending).rejects.toMatchObject(unavailableOrigin);
  expect(await confirmation()).toEqual(former);
  expect(pack.calls()).toBe(6); // One advertisement for trunk and known branches, then fetch.

  await expect(check(trunk)).resolves.toMatchObject({ kind: "answered" });
  const confirmed = await confirmation();
  expect(confirmed).toMatchObject({
    revision: trunk,
    branches: expect.arrayContaining([{ branch, head: laterHead }]) as unknown,
  });
  expect(later(confirmed, former)).toBe(true);
  expect(pack.calls()).toBe(8);
  expect(runGh).not.toHaveBeenCalled();
});

test("a failed probe preserves a deleted branch's last confirmation until origin confirms its absence", async () => {
  const older: RevisionFacts = sharedReadsFacts();
  const { repository, source, pack, check, board, confirmation } =
    await watchedChecks(
      makeMe.aRepository
        .withRevision("older", older)
        .withRevision("published", {
          files: { "publication.txt": "Second commit.\n" },
        })
        .please(),
    );
  const { older: head, published: revision } = repository.revisions;
  publishBranch(repository.origin, source.ref, revision);
  publishBranch(repository.origin, branch, head);
  await expect(board()).resolves.toMatchObject({
    kind: "answered",
    answer: { revision },
  });

  const first = await check(revision, branch);
  const former = await confirmation();
  expect(former).toMatchObject({
    revision,
    confirmedAt: expect.any(String) as unknown,
    branches: expect.arrayContaining([{ branch, head }]) as unknown,
  });
  expect(first).toMatchObject({
    kind: "answered",
    answer: {
      revision,
      changed: false,
      branches: [{ branch, head }],
    },
  });
  expect(first).not.toHaveProperty("answer.confirmedAt");
  const before = pack.calls();

  publishBranch(repository.origin, branch, undefined);
  const away = `${repository.origin}-unreachable`;
  renameSync(repository.origin, away);
  try {
    await expect(check(revision, branch)).rejects.toMatchObject(
      unavailableOrigin,
    );
    expect(await confirmation()).toEqual(former);
    expect(pack.calls()).toBe(before + 1);
  } finally {
    renameSync(away, repository.origin);
  }

  const recovered = await check(revision, branch);
  const current = await confirmation();
  expect(current).toMatchObject({
    revision,
    confirmedAt: expect.any(String) as unknown,
    branches: expect.arrayContaining([{ branch, head: null }]) as unknown,
  });
  expect(later(current, former)).toBe(true);
  expect(recovered).toMatchObject({
    kind: "answered",
    answer: {
      revision,
      changed: false,
      branches: [{ branch, head: null }],
    },
  });
  expect(recovered).not.toHaveProperty("answer.confirmedAt");
  expect(pack.calls()).toBe(before + 2);
  expect(runGh).not.toHaveBeenCalled();
});
