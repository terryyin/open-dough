// Published starting histories and Actions evidence for Taken CI comparisons.
import type { Page } from "@playwright/test";
import { agentIdentity } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import {
  queuedReadyRepository,
  storyA,
  storyB,
  takeRevision,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import { publishCommittedOrigin } from "../committedOrigin.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";
import type { StartOrigin } from "./startOrigin.ts";
import { dashboardDeveloper } from "./startOriginInstallation.ts";
import { startWorkspacePath } from "./startOriginWorkspace.ts";
import {
  finalPlanningRevision,
  withComparisonBaseline,
} from "./storyCiComparisonBaseline.ts";
import { serveActionsFor } from "./storyCiComparisonFixture.ts";
import { observedFirstAttempts } from "./storyCiObservedJobs.ts";

const takenAgent = "Yui";
const claimant = agentIdentity(takenAgent);
const author = { name: claimant.agent, email: claimant.email };
const storyBranch = "claude/another-agent";
export const takenComparisonProfile = `.planning/${claimant.path}`;

function comparedTake(branch?: string) {
  return withComparisonBaseline(queuedReadyRepository()).withRevision("claim", {
    ...takeRevision({
      story: storyA,
      queued: [storyB],
      agent: takenAgent,
      committer: dashboardDeveloper,
      host: "claude",
      publisher: "another-publisher",
      ...(branch === undefined ? {} : { branch }),
    }),
    parents: [finalPlanningRevision],
  });
}

export function takenComparedBranch() {
  return comparedTake(storyBranch)
    .withRevision("branch tip", {
      message: "story implementation on the branch",
      author,
      committer: dashboardDeveloper,
      files: { "src/story.ts": "taken story work\n" },
    })
    .withBranch("main", "claim")
    .withBranch(storyBranch, "branch tip");
}

export const takenComparedBranchOrigin = takenComparedBranch()
  .withWorkspace(storyBranch, { from: "branch tip", agent: claimant.agent })
  .please();

export function takenComparisonWorkspace(origin: StartOrigin) {
  return startWorkspacePath(origin.project, storyBranch);
}

export const takenComparedTrunkOrigin = comparedTake()
  .withRevision("trunk tip", {
    message: "story implementation on trunk",
    author,
    committer: dashboardDeveloper,
    files: { "src/trunk-story.ts": "taken trunk work\n" },
  })
  .please();

async function serveTakenComparison(
  pageOrGitHub: Page | FakeGitHub,
  origin: StartOrigin,
  trunk: string,
  tip: string,
  runId: number,
  branch?: string,
) {
  const baseline = origin.revision("built baseline");
  const committed = await publishCommittedOrigin(pageOrGitHub, {
    repoDir: origin.origin,
    revision: trunk,
    repository: "terryyin/open-dough",
    follows: true,
    realHistory: true,
  });
  const firstAttempts = observedFirstAttempts(baseline, tip, runId);
  const actions = serveActionsFor(committed, firstAttempts.runs, {}, branch);
  actions.serveJobs(firstAttempts.jobs);
  return {
    identity: storyA.identity,
    title: storyA.title,
    baseline,
    initialRuns: firstAttempts.runs,
    ...actions,
  };
}

export async function serveTakenComparedBranch(
  pageOrGitHub: Page | FakeGitHub,
  origin: StartOrigin,
  publishedTrunk = origin.revision("claim"),
) {
  const branchTip = origin.revision("branch tip");
  return {
    ...(await serveTakenComparison(
      pageOrGitHub,
      origin,
      publishedTrunk,
      branchTip,
      102,
      storyBranch,
    )),
    branch: storyBranch,
    branchTip,
    claimParent: origin.revision(finalPlanningRevision),
  };
}

export async function serveTakenComparedTrunk(page: Page, origin: StartOrigin) {
  const trunkTip = origin.revision("trunk tip");
  return {
    ...(await serveTakenComparison(page, origin, trunkTip, trunkTip, 201)),
    trunkTip,
  };
}
