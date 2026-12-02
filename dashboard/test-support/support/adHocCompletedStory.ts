// A story-linked ad hoc session after its Done story was published and the
// original worktree retired. It keeps the legacy capture's exact comparison.
import { rmSync } from "node:fs";
import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  storyA,
  storyB,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import { performCheckoutWork } from "../../../Distribution/tests/support/repository-checkout-work.mjs";
import type { IntentCoverage } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-done-record.mjs";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import { advanceCompletedTrunk } from "./completedStoryVisibleActions.ts";
import { publishCompletedStory } from "./completedStoryPublication.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import { keepLaunchRecords } from "./launchStore.ts";
import { queuedIdentity, type StartOrigin } from "./startOrigin.ts";
import { lines } from "./storyReviewWorktree.ts";

type AdHocCompletedStory = {
  readonly identity: string;
  readonly title: string;
  readonly completion: string;
  readonly trunk: string;
  readonly base: string;
  readonly record: LaunchRecord;
};

export async function retainAdHocCompletedStory(
  dashboard: DashboardServer,
  origin: StartOrigin,
  {
    title,
    intentCoverage,
    implementationFiles,
    landingRepository = origin.project,
  }: {
    readonly title: string;
    readonly intentCoverage?: IntentCoverage;
    readonly implementationFiles?: Readonly<Record<string, string>>;
    readonly landingRepository?: string;
  },
): Promise<AdHocCompletedStory> {
  await origin.publishRevision({
    message: "initial shared file",
    files: { "shared.txt": lines("line") },
  });
  // The session's story branch starts at the published claim, trunk's tip,
  // and delivers one story commit on it.
  const { workspace, branch, claim } = await origin.publishTake({
    agent: "Yui",
    story: storyA,
    queued: [storyB],
    mode: "story-branch",
  });
  await performCheckoutWork(
    { integration: workspace, fixture: origin.machine },
    makeMe.aCheckoutWork
      .committing("story", {
        at: new Date().toISOString(),
        message: "story implementation",
        files: {
          "shared.txt": lines("line").replace("line 0\n", "story first\n"),
          "ad-hoc-result.txt": "completed from ad hoc session\n",
          ...implementationFiles,
        },
      })
      .please(),
  );
  const completion = publishCompletedStory(origin, {
    workspace,
    branch,
    mode: "story-branch",
    missingAgent: false,
    completionConflict: false,
    intentCoverage,
    retainWorkspace: false,
    // codexStart installs skills under `.agents/skills`.
    skillsDirectory: ".agents/skills",
  });
  const trunk = advanceCompletedTrunk(origin);
  const retiredWorkspace = path.join(
    origin.machine,
    "retired-ad-hoc-workspace",
  );
  rmSync(retiredWorkspace, { recursive: true, force: true });
  const landing = makeMe.aLaunchLanding
    .capturedFrom({ repository: landingRepository })
    .comparing({ base: claim, revision: completion });
  const record = makeMe.aLaunchRecord
    .adHoc({
      instruction: title,
      title,
      storyIdentity: queuedIdentity,
    })
    .reportingThrough({
      origin: dashboard.origin,
      command: "report",
    })
    .inIsolatedWorkspace({
      workspace: retiredWorkspace,
      branch: "ad-hoc/retired",
    })
    .withLanding(landing)
    .completedWith({ message: "Landed the ad hoc completion." })
    .markedDone()
    .launchedAt(new Date(Date.now() - 60_000).toISOString())
    .please();
  keepLaunchRecords(dashboard, [record]);
  return {
    identity: queuedIdentity,
    title: "Story A",
    completion,
    trunk,
    base: claim,
    record,
  };
}
