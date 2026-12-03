// A recovered session's file read, routed through the file endpoints, shows a
// file of one of the pruned record's recorded pairs at the pin its session
// history answered, with no remote request; files, pairs and sessions outside
// that record are refused, as current session file reads refuse theirs.
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { launchExactReads } from "../../server/launchExactReads.ts";
import {
  reviewedFileDiff,
  reviewedFileText,
} from "../../server/storyReviewFileResponse.ts";
import { reviewedFileInput } from "../../server/storyReviewInput.ts";
import {
  storyReviewEndpoint,
  storyReviewFileEndpoint,
  storyReviewFileTextEndpoint,
} from "../../src/storyReviewContract.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  aPrunedTwoRangeSession,
  historyPin,
} from "../support/prunedSessionHistoryCase.ts";

type Opened = Awaited<ReturnType<typeof aPrunedTwoRangeSession>>;

const signal = () => new AbortController().signal;

const admitted = async (endpoint: string, query: Record<string, string>) => {
  const read = launchExactReads.get(endpoint);
  if (read === undefined) throw new Error(`${endpoint} is not routed.`);
  const request = await read(
    new URL(`http://local${endpoint}?${new URLSearchParams(query)}`),
  );
  if (
    request.kind !== "story-review-file" &&
    request.kind !== "story-review-file-text"
  )
    throw new Error(`Expected a file read: ${request.kind}`);
  return request.read;
};

const diffOf = async (query: Record<string, string>) =>
  reviewedFileDiff(
    await reviewedFileInput(
      await admitted(storyReviewFileEndpoint, query),
      signal(),
    ),
    signal(),
  );

const textOf = async (query: Record<string, string>) =>
  reviewedFileText(
    await reviewedFileInput(
      await admitted(storyReviewFileTextEndpoint, query),
      signal(),
    ),
    signal(),
  );

// The second recorded range's file, read as the history recovered it.
const secondFile = (
  opened: Opened,
  pin: string,
  query: Record<string, string> = {},
) => ({
  source: "open-dough",
  recovered: opened.record.sessionId,
  pin,
  baseline: opened.second.base,
  tree: opened.second.candidate,
  path: "second.md",
  ...query,
});

test("a recovered session's second-range file diff and text are read at the history's pin with no remote request", async () => {
  const opened = await aPrunedTwoRangeSession((record) =>
    record.forStory("SEED-418#recover"),
  );
  const pin = await historyPin(opened);
  const recording = stubRemoteRequestRecording(opened.machine);

  const diff = await diffOf(secondFile(opened, pin));
  const text = await textOf(secondFile(opened, pin));

  expect(diff).toMatchObject({ kind: "diff" });
  expect("printed" in diff && diff.printed).toContain("+second");
  expect(text).toEqual({ kind: "text", baseline: null, tree: "second\n" });
  expect(recording.requests()).toEqual([]);
});

test("refuses a file, a pair or a session outside the recovered record", async () => {
  const opened = await aPrunedTwoRangeSession();
  const pin = await historyPin(opened);

  await expect(
    diffOf(secondFile(opened, pin, { path: "first.md" })),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    diffOf(secondFile(opened, pin, { baseline: opened.first.base })),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    diffOf(secondFile(opened, pin, { recovered: randomUUID() })),
  ).rejects.toMatchObject({ status: 404 });
});

test("the pruned UUID read through the current session file route stays unknown", async () => {
  const opened = await aPrunedTwoRangeSession((record) =>
    record.forStory("SEED-418#recover"),
  );
  // The history read confirms the trunk the current file route reads.
  await historyPin(opened);

  await expect(
    diffOf({
      source: "open-dough",
      baseline: opened.second.base,
      tree: opened.second.candidate,
      path: "second.md",
      identity: "SEED-418#recover",
      published: opened.record.sessionId,
    }),
  ).rejects.toMatchObject({ status: 404 });
});

// A well-formed file within some pair, for reads that name one.
const aPairFile = {
  baseline: "a".repeat(40),
  tree: "b".repeat(40),
  path: "a.md",
};

for (const scope of [
  { identity: "SEED-418#recover" },
  { repository: "/elsewhere" },
  { published: randomUUID() },
  { completion: "c".repeat(40) },
])
  test(`refuses caller-supplied ${Object.keys(scope).join()} scope on a recovered file read`, async () => {
    await expect(
      admitted(storyReviewFileEndpoint, {
        source: "open-dough",
        recovered: randomUUID(),
        pin: "c".repeat(40),
        ...aPairFile,
        ...scope,
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

for (const malformed of [
  { recovered: "not-a-uuid" },
  { pin: "HEAD" },
  { pin: "c".repeat(39) },
])
  for (const [endpoint, named] of [
    [storyReviewEndpoint, {}],
    [storyReviewFileEndpoint, aPairFile],
    [storyReviewFileTextEndpoint, aPairFile],
  ] as const)
    test(`refuses a historical read on ${endpoint} naming malformed ${JSON.stringify(malformed)}`, async () => {
      const read = launchExactReads.get(endpoint);
      const query = {
        source: "open-dough",
        recovered: randomUUID(),
        pin: "c".repeat(40),
        ...named,
        ...malformed,
      };
      await expect(async () =>
        read?.(
          new URL(`http://local${endpoint}?${new URLSearchParams(query)}`),
        ),
      ).rejects.toMatchObject({ status: 400 });
    });
