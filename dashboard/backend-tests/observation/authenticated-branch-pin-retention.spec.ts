import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../../Distribution/tests/support/published-seed.mjs";
import { BranchHeads } from "../../server/branchHeads.ts";
import { execGh, runGh } from "../../server/ghRead.ts";
import {
  performBranchHeadRead,
  performOnBranch,
} from "../../server/performedBranchRead.ts";
import { demandVerifiedTrunk } from "../../server/performedRefRead.ts";
import { performRevisionCheck } from "../../server/performedRevisionCheck.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import { freshPin, git, opened } from "../review/verifiedOriginTrunkCase.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  execGh: vi.fn(),
  runGh: vi.fn(),
}));

const source = makeMe.aPublishedSource.openDough.please();
const branch = "story/retained";
const seedPath = ".planning/seeds/SEED-branch.md";
const planPath = ".planning/slice-plans/092-branch/PLAN.md";
const firstPlan = "# First branch plan\n\n## Slices\n";
const rewrittenPlan = "# Rewritten branch plan\n\n## Slices\n";
const story = makeMe.aBacklogEntry
  .with({
    identity: "SEED-branch#story",
    href: "seeds/SEED-branch.md#story",
    title: "Branch story",
  })
  .please();

const description = makeMe.aRepository
  .withRevision("trunk", {
    backlog: { taken: [story] },
    files: {
      [seedPath]: `# Seed\n\n${renderStorySection(story)}`,
      [planPath]: "# Trunk plan\n",
    },
    storyStates: [
      {
        identity: story.identity,
        href: story.href,
        ...makeMe.aStoryPreparation
          .plannedIn("../slice-plans/092-branch/PLAN.md")
          .please(),
      },
    ],
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({
          name: "Yui",
          identity: story.identity,
          mode: "story-branch",
          branch,
        })
        .please(),
    ],
  })
  .withRevision("first", { files: { [planPath]: firstPlan } })
  .withRevision("rewritten", {
    parents: ["trunk"],
    files: { [planPath]: rewrittenPlan },
  })
  .withBranch(source.ref, "trunk")
  .withBranch(branch, "first")
  .please();

async function branchPlan(limit?: number) {
  const {
    repository: { origin, revisions, fixture },
    read: verifyTrunk,
    pinned,
    signal,
  } = await opened(description, source);
  const { trunk: revision, first, rewritten } = revisions;
  const publish = (head: string | undefined) => {
    publishBranch(origin, branch, head);
  };
  await expect(verifyTrunk()).resolves.toMatchObject({
    kind: "verified",
    revision,
  });
  const remote = stubRemoteRequestRecording(fixture);
  const review = reviewRepositoryPath(source);
  const branches = new BranchHeads(limit);
  const readers = {
    pinned,
    branches,
    trunks: new SharedVerifiedOriginTrunk({ reuseMs: () => 0 }),
  };
  const resolveHead = (admissions = branches) =>
    performBranchHeadRead(
      { ...readers, branches: admissions },
      source,
      { kind: "branch-head-at", revision, branch },
      signal,
    );
  const check = () =>
    performRevisionCheck(
      readers,
      source,
      { since: revision, watched: [branch] },
      signal,
      () =>
        demandVerifiedTrunk(readers.trunks, pinned, source, signal, {
          fresh: true,
        }),
    );
  const planAt = (head: string, memo = pinned) =>
    performOnBranch(
      { ...readers, pinned: memo },
      source,
      { kind: "file-at", revision, path: planPath },
      { branch, head },
      signal,
    );
  const pins = () =>
    git(
      review,
      "for-each-ref",
      "--format=%(objectname)",
      "refs/open-dough/board-pins",
    )
      .split("\n")
      .filter(Boolean)
      .sort();
  return {
    first,
    rewritten,
    revision,
    review,
    branches,
    publish,
    resolveHead,
    check,
    planAt,
    pins,
    remote,
  };
}

const resolved = (head: string) => ({
  kind: "answered",
  answer: { branch, head },
});
const watched = (head: string | null) => ({
  kind: "answered",
  answer: { branches: [{ branch, head }] },
});
const plan = (head: string, text: string) => ({
  kind: "answered",
  answer: { revision: head, path: planPath, text },
});
const refused = { kind: "refused", status: 409 };

test(
  "keeps an admitted plan through a divergent rewrite, deletion, and Review garbage collection",
  {
    // This case runs real Git fetches and garbage collection alongside other workers.
    timeout: 10_000,
  },
  async () => {
    vi.clearAllMocks();
    const {
      first,
      rewritten,
      revision,
      review,
      publish,
      resolveHead,
      check,
      planAt,
      pins,
      remote,
    } = await branchPlan();

    await expect(resolveHead()).resolves.toMatchObject(resolved(first));
    await expect(planAt(first)).resolves.toEqual(plan(first, firstPlan));
    expect(git(review, "cat-file", "-t", revision)).toBe("commit");
    await expect(planAt(revision)).resolves.toMatchObject(refused);

    publish(rewritten);
    await expect(check()).resolves.toMatchObject(watched(rewritten));
    publish(undefined);
    await expect(check()).resolves.toMatchObject(watched(null));
    git(
      review,
      "reflog",
      "expire",
      "--expire=now",
      "--expire-unreachable=now",
      "--all",
    );
    git(review, "gc", "--prune=now");

    const containing = git(review, "for-each-ref", "--contains", first);
    expect(containing).toMatch(/refs\/open-dough\/board-pins\//);
    expect(containing.split("\n")).toHaveLength(1);
    expect(pins()).toEqual([first, rewritten].sort());
    const before = remote.requests();
    await expect(planAt(first, freshPin())).resolves.toEqual(
      plan(first, firstPlan),
    );
    expect(remote.requests()).toEqual(before);
    expect(runGh).not.toHaveBeenCalled();
    expect(execGh).not.toHaveBeenCalled();
  },
);

test("eviction and server close release only that boundary's retained ref", async () => {
  const {
    first,
    rewritten,
    branches,
    publish,
    resolveHead,
    check,
    planAt,
    pins,
  } = await branchPlan(1);
  const other = new BranchHeads();
  await Promise.all([resolveHead(), resolveHead(other)]);
  expect(pins()).toEqual([first, first]);

  publish(rewritten);
  await expect(check()).resolves.toMatchObject(watched(rewritten));
  await expect(planAt(first)).resolves.toMatchObject(refused);
  expect(pins()).toEqual([first, rewritten].sort());
  expect(other.resolved(source, branch, first)).toBe(true);

  await other.close();
  expect(pins()).toEqual([rewritten]);
  await branches.close();
  expect(pins()).toEqual([]);
});
