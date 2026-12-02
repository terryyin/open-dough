// The queued story's Done Review, opened as a fresh server's first open: on
// its own project refresh. `doneReviewCase` configures a described Done
// history as the open-dough project whose execution checkout is the
// integration checkout, and reads that review's files.
import { realpathSync, renameSync } from "node:fs";
import { expect } from "vitest";
import type { RepositoryDescription } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { storyReview } from "../../server/storyReview.ts";
import { reviewedFileDiff } from "../../server/storyReviewFileResponse.ts";
import type { StoryReview } from "../../src/storyReviewContract.ts";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import { queuedIdentity } from "../../test-support/support/startOrigin.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";

export const doneSubject = { source: "open-dough", identity: queuedIdentity };
export type PublishedDoneReview = Extract<StoryReview, { kind: "published" }>;

export const openDoneReview = (signal: AbortSignal) =>
  storyReview({ read: { subject: doneSubject, completed: true } }, signal, {
    refresh: new ProjectRefresh(),
  });

export async function publishedDoneReview(signal: AbortSignal) {
  const review = await openDoneReview(signal);
  if (review.kind !== "published") throw new Error("No published review");
  return review;
}

export const diffContaining = (text: string) => ({
  kind: "diff",
  printed: expect.stringContaining(text) as unknown,
});

export async function doneReviewCase(history: RepositoryDescription<string>) {
  const signal = new AbortController().signal;
  const { repository, home } = await configuredFixtureProject(history);
  const origin = {
    machine: repository.fixture,
    origin: repository.origin,
    project: repository.integration,
  };
  const revision = (name: string) => {
    const commit = repository.revisions[name];
    if (commit === undefined)
      throw new Error(`This history names no revision ${name}`);
    return commit;
  };
  const completion = revision("completion");
  const readFile = (
    { baseline, tree }: PublishedDoneReview,
    path = "[literal]*.txt",
    at = completion,
  ) =>
    reviewedFileDiff(
      { read: { subject: doneSubject, completion: at, baseline, tree, path } },
      signal,
    );
  // Records origin requests from here on; `since()` lists the later ones.
  const recordOriginRequests = () => {
    const recording = stubRemoteRequestRecording(origin.machine);
    const reviewRepository = homeReviewRepository(realpathSync(home));
    const mark = () => recording.requests().length;
    let from = mark();
    return {
      fetches: () => recording.fetchesIn(reviewRepository),
      startHere: () => {
        from = mark();
      },
      since: () => recording.requests().slice(from),
    };
  };
  const takeOriginAway = () => {
    renameSync(origin.origin, `${origin.origin}-away`);
  };
  return {
    origin,
    revision,
    completion,
    open: () => openDoneReview(signal),
    published: () => publishedDoneReview(signal),
    readFile,
    recordOriginRequests,
    takeOriginAway,
  };
}
