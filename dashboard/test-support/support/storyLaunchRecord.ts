// Story A's launch record naming its worktree (./storyReviewWorktree.ts),
// kept in the machine launch store (./launchStore.ts).

import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import { keepLaunchRecords } from "./launchStore.ts";
import { queuedIdentity, type StartOrigin } from "./startOrigin.ts";
import { branch, git, storyWorktree } from "./storyReviewWorktree.ts";

// Story A's execution in the session given, as one the synthetic `claude`
// lists; callers state what its start established.
export const storyALaunch = (
  { sessionId, shortId } = { sessionId: "story-a-session", shortId: "story-a" },
) =>
  makeMe.aLaunchRecord
    .executing({ identity: queuedIdentity, title: "Story A" })
    .inClaudeSession({ sessionId, shortId });

// Story A's launch record, its start naming the worktree, of the session
// given.
export const storyALaunchRecord = (
  workspace: string,
  session?: { sessionId: string; shortId: string },
): LaunchRecord =>
  storyALaunch(session).onStoryBranch({ workspace, branch }).please();

// Story A's kept launch record, its start naming the worktree.
export const keepLaunchRecord = (
  dashboard: DashboardServer,
  workspace: string,
) => {
  keepLaunchRecords(dashboard, [storyALaunchRecord(workspace)]);
};

// A launch whose comparison was captured when the named pair reached origin.
export function publishedStoryReview(
  origin: StartOrigin,
  {
    base,
    revision,
    story = { identity: queuedIdentity, title: "Story A" },
    worktree = { workspace: storyWorktree(origin).workspace, branch },
  }: {
    base: string;
    revision: string;
    story?: { identity: string; title: string };
    worktree?: { workspace: string; branch: string };
  },
) {
  const onStoryA = story.identity === queuedIdentity;
  const reference = onStoryA
    ? "88888888-8888-4888-8888-888888888888"
    : "99999999-9999-4999-8999-999999999999";
  const record = makeMe.aLaunchRecord
    .executing(story)
    .inClaudeSession({
      sessionId: onStoryA ? "story-a-session" : "story-b-session",
    })
    .onStoryBranch(worktree)
    .reportingThrough({
      reference,
      origin: "http://127.0.0.1:1",
      command: "report-completion",
    })
    .withLanding(
      makeMe.aLaunchLanding
        .capturedFrom({ repository: origin.origin, identity: story.identity })
        .comparing({ base, revision }),
    )
    .please();
  return { base, revision, reference, record };
}

// Make the fixture changes an accepted origin pair before offering their review.
export function keepPublishedStoryReview(
  dashboard: DashboardServer,
  origin: StartOrigin,
  workspace: string,
  story = { identity: queuedIdentity, title: "Story A" },
) {
  if (git(workspace, "status", "--porcelain") !== "")
    makeMe
      .theWorkspace(workspace)
      .commitAll("Publish the review files")
      .please();
  git(workspace, "fetch", "--quiet", "origin", "main");
  const base = git(workspace, "rev-parse", "origin/main");
  git(workspace, "merge", "--quiet", "--no-edit", base);
  const revision = git(workspace, "rev-parse", "HEAD");
  git(workspace, "push", "--quiet", "origin", "HEAD:refs/heads/main");
  const review = publishedStoryReview(origin, {
    base,
    revision,
    story,
    worktree: { workspace, branch: git(workspace, "branch", "--show-current") },
  });
  keepLaunchRecords(dashboard, [review.record]);
  return review;
}
