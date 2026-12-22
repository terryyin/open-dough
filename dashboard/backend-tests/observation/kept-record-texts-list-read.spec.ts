// A list of records read at a pin asks Git only for the texts not kept
// there, keeps each text read at its path, and keeps nothing once its
// request is abandoned.
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { RetainedAnswers } from "../../server/retainedAnswers.ts";
import { RevisionMemo } from "../../server/revisionMemo.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";
import { gitTrace2StartsSoFar } from "../support/gitTrace2Starts.ts";
import { sessionsDirectory } from "../support/publishedSessionListings.ts";

const firstPath = `${sessionsDirectory}/first.json`;
const secondPath = `${sessionsDirectory}/second.json`;

// A Review repository whose pin lists two records, read through pinned texts
// that hold nothing yet, with the Git commands started since its records were listed
// and each text those pinned texts keep.
async function twoListedRecords() {
  const { repository, source, signal, read } = await opened(
    makeMe.aRepository
      .withRevision("published", {
        files: {
          [firstPath]: "first text in Git",
          [secondPath]: "second text in Git",
        },
      })
      .please(),
  );
  await read();
  const revision = repository.revisions.published;
  const retained = new RetainedAnswers({
    directory: path.join(repository.fixture, "retained"),
  });
  const kept = vi.spyOn(retained, "kept");
  const listed = (file: string) => ({
    path: file,
    sha: git(repository.origin, "rev-parse", `${revision}:${file}`),
  });
  const first = listed(firstPath);
  const second = listed(secondPath);
  const trace = path.join(repository.fixture, "list-read-git-trace.json");
  vi.stubEnv("GIT_TRACE2_EVENT", trace);
  return {
    source,
    revision,
    signal,
    pinned: new PinnedTexts(new RevisionMemo(retained)),
    first,
    second,
    // `completed` leaves out a command stopped before it answered.
    started: async ({ completed = false } = {}) =>
      (await gitTrace2StartsSoFar(trace, completed)).map((argv) =>
        argv.join(" "),
      ),
    // The texts kept, in the order kept.
    keptTexts: () => kept.mock.calls.map(([, text]) => text),
  };
}

test("a list with one record kept asks Git only for the other, which the path's single readers then answer without Git", async () => {
  const { source, revision, signal, pinned, first, second, started } =
    await twoListedRecords();
  // Kept text Git does not hold, listed by a blob ID the repository lacks:
  // asking Git for it would fail the read.
  pinned.remember(source, revision, firstPath, "first text as kept");
  const keptOnly = { path: firstPath, sha: "0".repeat(40) };

  await expect(
    pinned.listReader(source, revision, signal)([keptOnly, second]),
  ).resolves.toEqual([
    { file: keptOnly, text: "first text as kept" },
    { file: second, text: "second text in Git" },
  ]);
  expect(await started()).toEqual(["cat-file --batch"]);

  await expect(
    pinned.reader(source, revision, signal)(secondPath),
  ).resolves.toBe("second text in Git");
  await expect(
    pinned.blobReader(source, revision, signal)(second),
  ).resolves.toBe("second text in Git");
  await expect(
    pinned.listReader(source, revision, signal)([first, second]),
  ).resolves.toEqual([
    { file: first, text: "first text as kept" },
    { file: second, text: "second text in Git" },
  ]);
  expect(await started()).toEqual(["cat-file --batch"]);
});

test("a list read abandoned while Git reads rejects with the abort and keeps nothing, so a later read asks Git for every record", async () => {
  const {
    source,
    revision,
    signal,
    pinned,
    first,
    second,
    started,
    keptTexts,
  } = await twoListedRecords();
  const request = new AbortController();
  const abandoned = pinned.listReader(
    source,
    revision,
    request.signal,
  )([first, second]);
  request.abort();

  await expect(abandoned).rejects.toBe(request.signal.reason);
  expect(keptTexts()).toEqual([]);
  expect(await started({ completed: true })).toEqual([]);

  await expect(
    pinned.listReader(source, revision, signal)([first, second]),
  ).resolves.toEqual([
    { file: first, text: "first text in Git" },
    { file: second, text: "second text in Git" },
  ]);
  expect(await started({ completed: true })).toEqual(["cat-file --batch"]);
  expect(keptTexts()).toEqual(["first text in Git", "second text in Git"]);
});
