// Project Intent browsing at the authenticated reader's typed entry: a
// published revision's tracked paths and literal file texts, read from the
// project's Review repository after one shared target sync.
import { mkdirSync, realpathSync, renameSync } from "node:fs";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import {
  stubFixtureHome,
  stubRemoteRequestRecording,
} from "../support/fixtureHome.ts";
import { performProjectBrowseRead } from "../../server/projectBrowseRead.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";

const source = makeMe.aPublishedSource.openDough.please();
const spaced = "docs/read me.md";
const removed = "notes/removed.txt";
const binary = "assets/logo.bin";

async function publishedProject(target: "first" | "second" = "first") {
  const initial = makeMe.aRepository.withRevision("first", {
    files: {
      [spaced]: "first text\n",
      [removed]: "removed later\n",
      [binary]: Buffer.from("\0binary"),
    },
  });
  const next = { files: { [spaced]: "second text\n" }, remove: [removed] };
  const history = await materializeRepository(
    (target === "second"
      ? initial.withRevision("second", next)
      : initial
          .withWorkspace("browse", { from: "first" })
          .withUnpublishedRevision("second", next)
    ).please(),
  );
  onTestFinished(async () => {
    vi.unstubAllEnvs();
    await history.cleanup();
  });
  const { first, second } = history.revisions;
  const { integration: writer, origin } = history;
  const home = path.join(history.fixture, "home");
  mkdirSync(home);
  stubFixtureHome(home, origin);
  const recording = stubRemoteRequestRecording(home);
  const signal = new AbortController().signal;
  const reviewRepository = reviewRepositoryPath(source);
  const tree = (revision: string) =>
    performProjectBrowseRead(
      source,
      { kind: "project-tree-at", revision },
      signal,
    );
  const file = (revision: string, path: string) =>
    performProjectBrowseRead(
      source,
      { kind: "project-file-at", revision, path },
      signal,
    );
  const fetches = () => recording.fetchesIn(realpathSync(reviewRepository));
  const pathsAt = (revision: string) =>
    git(writer, "ls-tree", "-r", "-z", "--name-only", revision)
      .split("\0")
      .filter(Boolean);
  return {
    first,
    second,
    origin,
    writer,
    reviewRepository,
    tree,
    file,
    fetches,
    pathsAt,
  };
}

test("concurrent cold tree reads share one target sync and list every tracked path", async () => {
  const { first, tree, file, fetches, pathsAt } = await publishedProject();

  const [inventory, concurrent] = await Promise.all([tree(first), tree(first)]);

  expect(fetches()).toBe(1);
  expect(concurrent).toEqual(inventory);
  expect(inventory).toEqual({
    kind: "answered",
    answer: { kind: "inventory", revision: first, paths: pathsAt(first) },
  });
  expect(pathsAt(first)).toEqual(
    expect.arrayContaining([spaced, removed, binary]),
  );
  await expect(file(first, spaced)).resolves.toEqual({
    kind: "answered",
    answer: {
      kind: "text",
      text: "first text\n",
      revision: first,
      path: spaced,
    },
  });
  expect(fetches()).toBe(1);
});

test("a newer published target is synced once, then each revision reads its own texts without fetching", async () => {
  const { first, second, writer, tree, file, fetches, pathsAt } =
    await publishedProject();
  await tree(first);
  git(
    writer,
    "push",
    "--quiet",
    "origin",
    `${second}:refs/heads/${source.ref}`,
  );

  await expect(tree(second)).resolves.toEqual({
    kind: "answered",
    answer: { kind: "inventory", revision: second, paths: pathsAt(second) },
  });
  expect(pathsAt(second)).not.toContain(removed);
  expect(fetches()).toBe(2);
  await expect(file(second, spaced)).resolves.toMatchObject({
    answer: { kind: "text", text: "second text\n" },
  });
  await expect(file(first, removed)).resolves.toMatchObject({
    answer: { kind: "text", text: "removed later\n" },
  });
  expect(fetches()).toBe(2);
});

test("an absent path and a nontext blob get their distinct file outcomes", async () => {
  const { second, file } = await publishedProject("second");

  await expect(file(second, removed)).resolves.toEqual({
    kind: "answered",
    answer: { kind: "absent", revision: second, path: removed },
  });
  await expect(file(second, binary)).resolves.toEqual({
    kind: "answered",
    answer: {
      kind: "unavailable",
      explanation: "The file has no textual content at that revision.",
      revision: second,
      path: binary,
    },
  });
});

test("a cold tree read whose target sync fails answers a recoverable unavailability", async () => {
  const { first, origin, tree } = await publishedProject();
  renameSync(origin, `${origin}-unreachable`);

  const answer = await tree(first);

  expect(answer).toMatchObject({
    kind: "answered",
    answer: { kind: "unavailable", revision: first },
  });
  if (answer.kind !== "answered" || !("explanation" in answer.answer))
    throw new Error("No unavailability explanation");
  expect(answer.answer.explanation).toContain(
    "The project's published files could not be read:",
  );
});

test("a locally present unpublished commit is refused for its tree and files", async () => {
  const { second, first, tree, file, reviewRepository, writer } =
    await publishedProject();
  await tree(first);
  git(
    reviewRepository,
    "fetch",
    "--quiet",
    "--no-write-fetch-head",
    writer,
    second,
  );
  const refusal = {
    kind: "refused",
    status: 409,
    message: "That revision is not published on this project's target.",
  };

  await expect(tree(second)).resolves.toEqual(refusal);
  await expect(file(second, spaced)).resolves.toEqual(refusal);
});

test("the generic file read still parses as a configured-location file read", () => {
  const revision = "a".repeat(40);
  expect(
    parseRequestedRead(
      new URLSearchParams({ source: "open-dough", revision, path: spaced }),
    ),
  ).toEqual({ kind: "file-at", revision, path: spaced });
});
