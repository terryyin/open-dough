// A published-session listing takes its listed records' text from local Git
// by their blob IDs in one batch, whatever the number of records.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  PinnedRecordFailure,
  recordTextsOf,
} from "../../server/localPinnedRecords.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { git, opened } from "../review/verifiedOriginTrunkCase.ts";
import { gitTrace2Starts } from "../support/gitTrace2Starts.ts";
import {
  advancingListings,
  filesOf,
  sessionsDirectory,
  type SessionRecord,
} from "../support/publishedSessionListings.ts";

// Session records numbered from `from` up to `to`, every fourth of the shown
// story.
const numbered = (from: number, to: number) =>
  Array.from(Array(to - from).keys(), (index) =>
    makeMe.aSessionRecord
      .identifiedBy(
        `${(from + index).toString(16).padStart(8, "0")}-cafe-4000-8000-112233445566`,
      )
      .forStory((from + index) % 4 === 0 ? "SEED-1#shown" : "SEED-2#elsewhere")
      .please(),
  );

const ofShownStory = (records: readonly SessionRecord[]) =>
  records.filter(({ story }) => story === "SEED-1#shown");

// Listings over an advancing trunk, each with the Git commands it started.
async function tracedListings(
  files: Readonly<Record<string, string>>,
  added: Readonly<Record<string, string>> = {},
) {
  const { fixture, revisions, advance, listing } = await advancingListings(
    files,
    added,
  );
  const trace = join(fixture, "listing-git-trace.json");
  vi.stubEnv("GIT_TRACE2_EVENT", trace);
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });
  // Git writes the trace at its first start.
  const starts = async () => (existsSync(trace) ? gitTrace2Starts(trace) : []);
  return {
    revisions,
    advance,
    // The listing's answer and each Git command it started, without the
    // object IDs that differ between revisions.
    listing: async (revision: string, story: string) => {
      const before = (await starts()).length;
      const response = await listing(revision, [story]);
      return {
        response,
        started: (await starts())
          .slice(before)
          .map((argv) => argv.join(" ").replace(/[0-9a-f]{40}/g, "<id>")),
      };
    },
  };
}

test("a listing starts the same Git commands for 2 records as for 12", async () => {
  const two = numbered(0, 2);
  const tenMore = numbered(2, 12);
  const { revisions, advance, listing } = await tracedListings(
    filesOf(...two),
    filesOf(...tenMore),
  );
  const ofTwo = await listing(revisions.first, "SEED-1#shown");
  expect(JSON.parse(ofTwo.response.body)).toEqual({
    revision: revisions.first,
    sessions: ofShownStory(two),
  });

  await advance();
  const ofTwelve = await listing(revisions.next, "SEED-1#shown");
  expect(JSON.parse(ofTwelve.response.body)).toEqual({
    revision: revisions.next,
    sessions: ofShownStory([...two, ...tenMore]),
  });
  expect(ofTwelve.started).toEqual(ofTwo.started);
  expect(
    ofTwelve.started.filter((command) => command.includes("cat-file --batch")),
  ).toHaveLength(1);
  expect(
    ofTwelve.started.filter(
      (command) =>
        command.includes("cat-file blob") ||
        (command.includes("ls-tree") && command.endsWith(".json")),
    ),
  ).toEqual([]);
});

test("a listing asked again at its revision, for the same or another story, starts no Git command", async () => {
  const { revisions, listing } = await tracedListings(
    filesOf(...numbered(0, 2)),
  );
  const cold = await listing(revisions.first, "SEED-1#shown");
  expect(cold.started).not.toEqual([]);

  for (const story of ["SEED-1#shown", "SEED-2#elsewhere"]) {
    const again = await listing(revisions.first, story);
    expect(again.response.status).toBe(200);
    expect(again.started).toEqual([]);
  }
});

test("a listed record that is not text fails the listing", async () => {
  const { revisions, listing } = await tracedListings({
    ...filesOf(...numbered(0, 1)),
    [`${sessionsDirectory}/binary.json`]: "a\0b",
  });
  const { response } = await listing(revisions.first, "SEED-1#shown");
  expect(response.status).toBe(502);
  expect(response.body).toContain(
    `Local Git could not read ${sessionsDirectory} at ${revisions.first} from the Review repository.`,
  );
});

const missing = "0".repeat(40);

// A Review repository holding `files`, with each file's blob ID and a blob
// of `{"`, a byte no UTF-8 text holds, then `"}`, that no revision lists.
async function reviewRepositoryOf(files: Readonly<Record<string, string>>) {
  const {
    repository,
    source: project,
    signal,
    read,
  } = await opened(
    makeMe.aRepository.withRevision("published", { files }).please(),
  );
  await read();
  return {
    project,
    signal,
    blobAt: (file: string) =>
      git(
        repository.origin,
        "rev-parse",
        `${repository.revisions.published}:${file}`,
      ),
    notUtf8: () =>
      execFileSync(
        "git",
        ["-C", reviewRepositoryPath(project), "hash-object", "-w", "--stdin"],
        {
          input: Buffer.from([0x7b, 0x22, 0xff, 0x22, 0x7d]),
          encoding: "utf8",
        },
      ).trim(),
  };
}

test("a batch read fails as unavailable for a blob the repository lacks", async () => {
  const file = `${sessionsDirectory}/held.json`;
  const { project, signal, blobAt } = await reviewRepositoryOf({
    [file]: "held text",
  });
  const held = blobAt(file);
  await expect(recordTextsOf(project, [held], signal)).resolves.toEqual(
    new Map([[held, "held text"]]),
  );
  await expect(recordTextsOf(project, [held, missing], signal)).rejects.toEqual(
    new PinnedRecordFailure("unavailable"),
  );
});

test("a batch read answers a blob that is not UTF-8 as its single read does, and its neighbours whole", async () => {
  const firstFile = `${sessionsDirectory}/first.json`;
  const lastFile = `${sessionsDirectory}/last.json`;
  const { project, signal, blobAt, notUtf8 } = await reviewRepositoryOf({
    [firstFile]: "first text",
    [lastFile]: "last text",
  });
  const first = blobAt(firstFile);
  const last = blobAt(lastFile);
  const odd = notUtf8();

  await expect(
    recordTextsOf(project, [first, odd, last], signal),
  ).resolves.toEqual(
    new Map([
      [first, "first text"],
      [odd, '{"\uFFFD"}'],
      [last, "last text"],
    ]),
  );
  await expect(recordTextsOf(project, [odd, missing], signal)).rejects.toEqual(
    new PinnedRecordFailure("unavailable"),
  );
});
