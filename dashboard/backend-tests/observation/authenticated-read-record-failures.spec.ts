import { chmodSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { runGh } from "../../server/ghRead.ts";
import { performPinnedFileRead } from "../../server/performedPinnedFileRead.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

test("fails to open a listed record whose local blob is corrupt", async () => {
  const source = makeMe.aPublishedSource.openDough.please();
  const file = "docs/release-notes.md";
  const record = makeMe.aBacklogEntry
    .with({
      title: "Release notes",
      identity: "SEED-test#release",
      href: `/${file}`,
    })
    .please();
  // Keep this small fixture's fetched objects loose regardless of user Git config.
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  const { pinned, repository, signal, read } = await opened(
    makeMe.aRepository
      .withRevision("published", {
        backlog: { taken: [record] },
        files: { [file]: "# Release notes\n" },
      })
      .please(),
    source,
  );
  const revision = repository.revisions.published;
  await expect(read()).resolves.toMatchObject({ kind: "verified", revision });
  const review = reviewRepositoryPath(source);
  const oid = git(review, "rev-parse", `${revision}:${file}`);
  const object = path.join(review, "objects", oid.slice(0, 2), oid.slice(2));
  chmodSync(object, 0o600);
  writeFileSync(object, "Corrupt loose object");
  const remote = stubRemoteRequestRecording(repository.fixture);
  await expect(
    performPinnedFileRead(
      pinned,
      source,
      { kind: "file-at", revision, path: file },
      signal,
    ),
  ).rejects.toMatchObject({ kind: "unavailable" });
  expect(runGh).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual([]);
});

test("reports unreadable local history for an admitted path", async () => {
  const source = makeMe.aPublishedSource.openDough.please();
  const file = "docs/release-notes.md";
  const record = makeMe.aBacklogEntry
    .with({
      identity: "SEED-test#release",
      href: `/${file}`,
      title: "Release notes",
    })
    .please();
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  const { pinned, repository, signal, read } = await opened(
    makeMe.aRepository
      .withRevision("added", { files: { [file]: "# Release notes\n" } })
      .withRevision("published", { backlog: { taken: [record] } })
      .please(),
    source,
  );
  const { added, published: revision } = repository.revisions;
  await expect(read()).resolves.toMatchObject({ kind: "verified", revision });
  const object = path.join(
    reviewRepositoryPath(source),
    "objects",
    added.slice(0, 2),
    added.slice(2),
  );
  chmodSync(object, 0o600);
  writeFileSync(object, "Corrupt ancestor");
  const remote = stubRemoteRequestRecording(repository.fixture);
  await expect(
    performPinnedFileRead(
      pinned,
      source,
      { kind: "commit-time-at", revision, path: file },
      signal,
    ),
  ).rejects.toMatchObject({ kind: "unavailable" });
  expect(runGh).not.toHaveBeenCalled();
  expect(remote.requests()).toEqual([]);
});
