import { expect, test } from "vitest";
import { storyReview } from "../../server/storyReview.ts";
import {
  fileDiffRequest,
  fileTextRequest,
} from "../../server/storyReviewFileRequest.ts";
import {
  reviewedFileDiff,
  reviewedFileText,
} from "../../server/storyReviewFileResponse.ts";
import {
  reviewedFileInput,
  reviewInput,
} from "../../server/storyReviewInput.ts";
import { storyReviewRequest } from "../../server/storyReviewRequest.ts";
import { historicalSessionFileQuery } from "../../src/reviewedFileRead.ts";
import {
  storyReviewEndpoint,
  storyReviewFileEndpoint,
  storyReviewFileTextEndpoint,
} from "../../src/storyReviewContract.ts";
import { historicalSessionReviewQuery } from "../../src/storyReviewRead.ts";
import { caseRefresh } from "../support/fixtureProject.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  aPrunedTwoRangeSession,
  readHistory,
} from "../support/prunedSessionHistoryCase.ts";

const url = (endpoint: string, query: Record<string, string>) =>
  new URL(`http://local${endpoint}?${new URLSearchParams(query)}`);

async function openHistory() {
  const session = await aPrunedTwoRangeSession();
  const history = await readHistory();
  if (history.kind !== "answered") throw new Error(history.reason);
  const row = history.sessions.find(
    (record) => record.sessionId === session.record.sessionId,
  );
  if (row === undefined)
    throw new Error("The history did not list the pruned session.");
  const scope = {
    source: "open-dough",
    pin: history.pin,
    recovered: row.sessionId,
  };
  const file = {
    ...scope,
    baseline: session.second.base,
    tree: session.second.candidate,
    path: "second.md",
  };
  return { ...session, scope, file };
}

const diffOf = async (query: Record<string, string>, signal: AbortSignal) => {
  const { read } = fileDiffRequest(url(storyReviewFileEndpoint, query));
  return reviewedFileDiff(await reviewedFileInput(read, signal), signal);
};

test("opens the recorded ranges and keeps their changes separate", async () => {
  const { record, scope, first, second } = await openHistory();
  const signal = new AbortController().signal;
  const refresh = caseRefresh();
  const review = async (run?: string) => {
    const query = historicalSessionReviewQuery({
      ...scope,
      ...(run === undefined ? {} : { run }),
    });
    const { read } = storyReviewRequest(url(storyReviewEndpoint, query));
    return storyReview(await reviewInput(read, signal, refresh), signal, {
      refresh,
    });
  };

  expect(await review()).toMatchObject({
    kind: "published-session",
    session: { story: record.story },
    ranges: 2,
    baseline: first.base,
    tree: first.candidate,
    files: [{ path: "first.md" }],
  });
  expect(await review("1")).toMatchObject({
    selectedRun: "1",
    baseline: second.base,
    tree: second.candidate,
    files: [{ path: "second.md" }],
  });
});

test("reads a recovered range's file diff and text without fetching origin again", async () => {
  const { file, home } = await openHistory();
  const remote = stubRemoteRequestRecording(home);
  const query = historicalSessionFileQuery(file);
  const signal = new AbortController().signal;

  expect(await diffOf(query, signal)).toMatchObject({
    kind: "diff",
    printed: expect.stringContaining("+second") as unknown,
  });
  const { read } = fileTextRequest(url(storyReviewFileTextEndpoint, query));
  expect(
    await reviewedFileText(await reviewedFileInput(read, signal), signal),
  ).toEqual({ kind: "text", baseline: null, tree: "second\n" });
  expect(remote.requests()).toEqual([]);
});

test("refuses files and pairs outside the recovered range", async () => {
  const { file, first } = await openHistory();
  const signal = new AbortController().signal;

  await expect(
    diffOf(historicalSessionFileQuery({ ...file, path: "first.md" }), signal),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    diffOf(
      historicalSessionFileQuery({ ...file, baseline: first.base }),
      signal,
    ),
  ).rejects.toMatchObject({ status: 409 });
});

test("refuses caller-supplied story scope and malformed historical pins", () => {
  const query = historicalSessionReviewQuery({
    source: "open-dough",
    recovered: "6389cf91-6638-4ad7-8805-8bd6ce77de01",
    pin: "c".repeat(40),
  });
  expect(() =>
    storyReviewRequest(
      url(storyReviewEndpoint, { ...query, identity: "SEED-418#recover" }),
    ),
  ).toThrow(expect.objectContaining({ status: 400 }));
  expect(() =>
    storyReviewRequest(url(storyReviewEndpoint, { ...query, pin: "HEAD" })),
  ).toThrow(expect.objectContaining({ status: 400 }));
});
