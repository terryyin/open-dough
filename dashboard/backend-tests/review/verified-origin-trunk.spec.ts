import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { commitDeclaredRevision } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { GhFailure } from "../../server/ghFailure.ts";
import { GitFailure } from "../../server/gitRunner.ts";
import {
  reviewRepositoryPath,
  syncedReviewRepository,
} from "../../server/reviewRepository.ts";
import { fixtureRepository } from "../support/fixtureHome.ts";
import { backlogPath, git, opened } from "./verifiedOriginTrunkCase.ts";
import {
  bareReview,
  heldUploadPack,
  readUntilClosed,
  refusingUploadPack,
  signalFifo,
} from "../support/heldUploadPack.ts";

test("an initial publication pins the published commit and its backlog bytes", async () => {
  const published = "Published membership.\n";
  const { repository, read } = await opened(
    makeMe.aRepository
      .withRevision("published", { files: { [backlogPath]: published } })
      .please(),
  );
  await expect(read()).resolves.toMatchObject({
    kind: "verified",
    revision: repository.trunkSha,
    backlog: published,
  });
});

test("a changed publication answers the new probed commit's backlog", async () => {
  const first = "First published backlog.\n";
  const next = "Changed published backlog.\n";
  const { repository, read } = await opened(
    makeMe.aRepository
      .withRevision("published", { files: { [backlogPath]: first } })
      .please(),
  );
  await expect(read()).resolves.toMatchObject({
    kind: "verified",
    revision: repository.trunkSha,
    backlog: first,
  });
  const moved = await commitDeclaredRevision(repository.integration, {
    files: { [backlogPath]: next },
  });
  git(
    repository.integration,
    "push",
    "--quiet",
    "origin",
    "HEAD:refs/heads/main",
  );
  await expect(read()).resolves.toMatchObject({
    kind: "verified",
    revision: moved,
    backlog: next,
  });
});

test("a transfer held while the ref moves from A to B is rejected, and a retry serves B", async () => {
  const atA = "Backlog at A.\n";
  const atB = "Backlog at B.\n";
  const { repository, source, read } = await opened(
    makeMe.aRepository
      .withRevision("a", { files: { [backlogPath]: atA } })
      .withRevision("b", { files: { [backlogPath]: atB } })
      .please(),
  );
  const publishedA = repository.revisions.a;
  git(repository.origin, "update-ref", "refs/heads/main", publishedA);
  const { heldFifo, releaseFifo } = heldUploadPack(
    repository.fixture,
    reviewRepositoryPath(source),
    repository.origin,
  );
  const held = readUntilClosed(heldFifo);
  const first = read();
  onTestFinished(async () => {
    await signalFifo(releaseFifo, false);
    await first.catch(() => undefined);
  });
  await expect(held).resolves.toBe("held\n");
  const publishedB = repository.revisions.b;
  git(repository.origin, "update-ref", "refs/heads/main", publishedB);
  await signalFifo(releaseFifo, true);
  await expect(first).resolves.toEqual({ kind: "rejected" });
  await expect(read()).resolves.toMatchObject({
    kind: "verified",
    revision: repository.revisions.b,
    backlog: atB,
  });
});

test("a missing ref is a missing trunk", async () => {
  const { read } = await opened(
    makeMe.aRepository
      .withRevision("published", {
        files: { [backlogPath]: "Present on main.\n" },
      })
      .please(),
    makeMe.aPublishedSource
      .with({
        id: "open-dough",
        label: "Open Dough",
        repository: fixtureRepository,
        ref: "absent",
      })
      .please(),
  );
  await expect(read()).resolves.toEqual({ kind: "missing-trunk" });
});

test("an unreadable backlog at the probed commit is not admitted", async () => {
  const { read } = await opened(
    makeMe.aRepository.withRevision("published", { backlog: null }).please(),
  );
  await expect(read()).resolves.toEqual({ kind: "unreadable-backlog" });
});

async function readRefusal(stderr: string) {
  const { repository, source, read } = await opened(
    makeMe.aRepository
      .withRevision("published", {
        files: { [backlogPath]: "Published membership.\n" },
      })
      .please(),
  );
  const { gate, say } = refusingUploadPack(repository.fixture);
  bareReview(reviewRepositoryPath(source), repository.origin, gate);
  say(`${stderr}\nfatal: Could not read from remote repository.\n`);
  return read();
}

test.each([
  {
    status: 401,
    stderr: `fatal: could not read Username for 'https://github.com/${fixtureRepository}.git': terminal prompts disabled`,
  },
  {
    status: 403,
    stderr:
      "error: RPC failed; HTTP 403 curl 22 The requested URL returned error: 403",
  },
])(
  "an explicit credential refusal is reported as HTTP $status",
  async ({ status, stderr }) => {
    const pending = readRefusal(stderr);
    await expect(pending).rejects.toBeInstanceOf(GhFailure);
    await expect(pending).rejects.toMatchObject({
      reason: { kind: "http", status },
    });
  },
);

test.each([
  "remote: Repository not found.",
  `fatal: Authentication failed for 'https://github.com/${fixtureRepository}.git/'`,
])(
  "an exit-128 check keeps Git's failure when it reports %s",
  async (stderr) => {
    const outcome = await readRefusal(stderr);

    if (outcome.kind !== "unavailable")
      throw new Error(`Expected unavailable origin, got ${outcome.kind}`);
    expect(outcome.failure).toBeInstanceOf(GitFailure);
    expect(outcome.failure?.stderr).toContain(stderr);
  },
);

test("Review fetches of another commit beside the check leave its verified revision", async () => {
  const published = "Published membership.\n";
  const { repository, source, signal, read } = await opened(
    makeMe.aRepository
      .withRevision("story", { files: { [backlogPath]: "Story.\n" } })
      .withRevision("published", { files: { [backlogPath]: published } })
      .please(),
  );
  const story = repository.revisions.story;
  git(repository.origin, "update-ref", "refs/heads/story", story);
  for (let round = 0; round < 8; round += 1) {
    const [checked] = await Promise.all([
      read(),
      syncedReviewRepository(source, signal, "story"),
      syncedReviewRepository(source, signal, "story"),
    ]);
    expect(checked).toMatchObject({
      kind: "verified",
      revision: repository.trunkSha,
      backlog: published,
    });
  }
});

test("a Review sync and the check that first use the Review repository together both proceed", async () => {
  const { repository, source, signal, read } = await opened(
    makeMe.aRepository
      .withRevision("published", { files: { [backlogPath]: "Published.\n" } })
      .please(),
  );
  const [checked] = await Promise.all([
    read(),
    syncedReviewRepository(source, signal),
  ]);
  expect(checked).toMatchObject({
    kind: "verified",
    revision: repository.trunkSha,
  });
});
