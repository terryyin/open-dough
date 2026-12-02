// A published session and two Story cards for Side panel replacement and
// perspective changes. Story B's report is recovered from native history.
import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { sidePanelPages } from "../sidePanelPages.ts";
import { keepLaunchRecords } from "./launchStore.ts";
import { test as base } from "./preparationPage.ts";
import { publishReviewSession } from "./publishedReviewSession.ts";
import { openBacklog } from "./sessionDialog.ts";
import {
  retiredCodexSession,
  storyBBranch,
  storyBReport,
  storyReviewReads,
} from "./sidePanelContents.ts";
import { otherQueuedIdentity } from "./startOrigin.ts";
import { storyLaunchWithPublishedReview } from "./storyLaunchRecord.ts";

const storyABranch = "codex/intent-review-story-a";
const sidePanelRepository = queuedReadyRepository()
  .withRevision("session changes", {
    files: { "story-b.txt": "trunk moved on\n" },
  })
  .withRevision("story A changes", {
    files: { "intent-story-a.txt": "published by another machine\n" },
  })
  .withWorkspace(storyABranch, { from: "story A changes" })
  .withWorkspace(storyBBranch, { from: "base" })
  .withUnpublishedRevision("story B changes", {
    files: { "story-b.txt": "story b\n" },
  })
  .please();

export const test = base.extend<{
  storiesAAndB: {
    reviewReads: readonly string[];
    journey: ReturnType<typeof sidePanelPages>;
    storyBSession: string;
    session: string;
  };
}>({
  originRepository: sidePanelRepository,
  storiesAAndB: async ({ page, dashboard, origin, codexProtocol }, use) => {
    if (codexProtocol === undefined) throw new Error("Missing native fixture");
    const session = publishReviewSession(origin, {
      base: origin.revision("base"),
      candidate: origin.revision("session changes"),
    });
    const worktrees = path.join(origin.project, ".worktrees");
    const storyAReview = storyLaunchWithPublishedReview(origin, {
      base: origin.revision("session changes"),
      revision: origin.revision("story A changes"),
      worktree: {
        workspace: path.join(worktrees, path.basename(storyABranch)),
        branch: storyABranch,
      },
    });
    const workspaceB = path.join(worktrees, path.basename(storyBBranch));
    keepLaunchRecords(dashboard, [
      storyAReview,
      makeMe.aLaunchRecord
        .executing({ identity: otherQueuedIdentity, title: "Story B" })
        .onStoryBranch({ workspace: workspaceB, branch: storyBBranch })
        .inCodexSession(
          retiredCodexSession(codexProtocol, workspaceB, storyBReport),
        )
        .please(),
    ]);
    const reviewReads = storyReviewReads(page);
    await page.setViewportSize({ width: 2400, height: 900 });
    await openBacklog(page, origin);
    await use({
      reviewReads,
      journey: sidePanelPages(page),
      session,
      storyBSession: codexProtocol.threadId,
    });
  },
});
