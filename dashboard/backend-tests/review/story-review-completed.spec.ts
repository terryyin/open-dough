// A Done review opens its immutable published comparison, and its exact file
// reads stay on that comparison as trunk, worktrees and checkouts move.
import { beforeAll, expect, test } from "vitest";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { agentIdentity } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { storyReview } from "../../server/storyReview.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  agentWorktree,
  claimWorktree,
} from "../../test-support/support/agentAuthoredWorktree.ts";
import {
  ordinaryCompletedReviewHistories,
  ordinaryTrunkModeCompletedHistory,
} from "../../test-support/support/completedStoryHistory.ts";
import {
  advanceCompletedTrunk,
  laterDeveloperCarriesDoneRecord,
} from "../../test-support/support/completedStoryVisibleActions.ts";
import { renameExecutionCheckout } from "../../test-support/support/reviewRepositoryFixture.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import {
  diffContaining,
  doneReviewCase as doneStory,
  doneSubject as subject,
} from "./doneStoryReview.ts";

// Each history's template is built before the cases that copy it.
for (const [, history] of ordinaryCompletedReviewHistories())
  beforeAll(() => prepareRepository(history));

const signal = new AbortController().signal;
const yui = agentIdentity("Yui").agent;

for (const [mode, history] of ordinaryCompletedReviewHistories())
  test(`a ${mode} completion reads its delivered file without origin requests, leaving interleaved work out`, async () => {
    const story = await doneStory(history);
    const review = await story.published();
    expect(review).toMatchObject({ completion: story.completion, agent: yui });
    const paths = review.files.map(({ path }) => path);
    expect(paths).toContain("shared.txt");
    expect(paths).not.toContain("other-story.txt");
    expect(paths).not.toContain("integration-other.txt");
    const requests = story.recordOriginRequests();

    const literal = await story.readFile(review);

    expect(requests.since()).toEqual([]);
    expect(literal).toMatchObject(
      diffContaining("+delivered on another machine"),
    );
  });

for (const [mode, history] of ordinaryCompletedReviewHistories())
  test(`a ${mode} completion reads its shared file's own lines without origin requests`, async () => {
    const story = await doneStory(history);
    const review = await story.published();
    const requests = story.recordOriginRequests();

    const shared = await story.readFile(review, "shared.txt");

    expect(requests.since()).toEqual([]);
    expect(shared).toMatchObject(diffContaining("+story first"));
    if (shared.kind !== "diff") throw new Error("No shared diff");
    expect(shared.printed).not.toContain("+other last");
    expect(shared.printed).not.toContain("-line 11");
  });

for (const [mode, history] of ordinaryCompletedReviewHistories())
  test(`a ${mode} completion keeps its comparison and file diff after later trunk`, async () => {
    const story = await doneStory(history);
    const review = await story.published();
    const literal = await story.readFile(review);

    advanceCompletedTrunk(story.origin);

    expect(await story.open()).toEqual(review);
    expect(await story.readFile(review)).toEqual(literal);
  });

for (const [mode, history, landedOnto] of ordinaryCompletedReviewHistories())
  test(`a ${mode} completion keeps its own delivery after a later story's branch merges trunk and fast-forwards`, async () => {
    const story = await doneStory(history);
    const delivered = await story.published();
    expect(delivered.completion).toBe(story.completion);
    // Started from trunk before the story's done record arrived.
    laterDeveloperCarriesDoneRecord(story.origin, story.revision(landedOnto));

    const review = await story.open();

    expect(review).toEqual(delivered);
    expect(await story.readFile(delivered, "shared.txt")).toMatchObject(
      diffContaining("+story first"),
    );
  });

test("a published completion stays fixed with competing dirty worktrees", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  const original = await story.published();
  const first = await claimWorktree(
    story.origin,
    yui,
    "ambiguous-a",
    story.completion,
    subject.identity,
  );
  git(first, "push", "--quiet", "origin", "HEAD:main");
  const second = await agentWorktree(
    story.origin,
    yui,
    "ambiguous-b",
    git(first, "rev-parse", "HEAD"),
  );
  makeMe.theWorkspace(first).writeAt("local-a.txt", "first only\n").please();
  makeMe.theWorkspace(second).writeAt("local-b.txt", "second only\n").please();

  const active = await storyReview({ read: { subject } }, signal, {
    refresh: new ProjectRefresh(),
  });
  const historical = await story.open();

  expect(active).toEqual({
    kind: "unavailable",
    explanation: "No published comparison is available for this story.",
  });
  expect(historical).toEqual(original);
  expect(await story.readFile(original)).toMatchObject(
    diffContaining("+delivered on another machine"),
  );
});

test("a moved execution checkout leaves the published review and its file diffs readable", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  const review = await story.published();
  renameExecutionCheckout(story.origin);

  const reopened = await story.open();

  expect(reopened).toEqual(review);
  expect(await story.readFile(review)).toMatchObject(
    diffContaining("+delivered on another machine"),
  );
});

test("opening a published review leaves the execution checkout's tracked trunk and working state where they were", async () => {
  const completed = ordinaryTrunkModeCompletedHistory();
  // Origin's trunk has advanced past what the checkout last synced.
  const story = await doneStory({
    ...completed,
    revisions: [
      ...completed.revisions,
      { name: "later", message: "later", fetched: false },
    ],
  });
  makeMe
    .theWorkspace(story.origin.project)
    .writeAt("uncommitted.txt", "kept\n")
    .please();
  const status = git(story.origin.project, "status", "--porcelain");

  expect(await story.open()).toMatchObject({ kind: "published" });

  expect(
    git(story.origin.project, "rev-parse", "refs/remotes/origin/main"),
  ).toBe(story.completion);
  expect(git(story.origin.project, "status", "--porcelain")).toBe(status);
});
