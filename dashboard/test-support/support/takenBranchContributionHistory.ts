import {
  queuedReadyRepository,
  storyA,
  storyB,
  takeRevision,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import { withLocalState } from "../../../Distribution/tests/support/repository-local-state.mjs";
import { dashboardDeveloper } from "./startOriginInstallation.ts";
import { byYui } from "./storyReviewTrunkAmbiguity.ts";
import { yui } from "./storyReviewTrunkCommits.ts";
import { branch } from "./storyReviewWorktree.ts";

function takenBranchTrunk() {
  return queuedReadyRepository()
    .withRevision("story start", {
      files: { "guides/mixed.txt": "original\n" },
    })
    .withRevision(
      "take",
      takeRevision({
        story: storyA,
        queued: [storyB],
        agent: yui.name as string,
        branch,
        committer: dashboardDeveloper,
      }),
    )
    .withRevision("incoming trunk", {
      files: {
        "guides/incoming.txt": "incoming trunk change\n",
        "guides/mixed.txt": "trunk edit\n",
      },
    })
    .withRevision("later trunk", {
      files: { "guides/later.txt": "not merged\n" },
    });
}

const branchContribution = {
  ...byYui,
  files: {
    "guides/branch.txt": "branch contribution\n",
    "guides/mixed.txt": "branch edit\n",
  },
};
const mergeTrunk = {
  ...byYui,
  parents: ["branch contribution", "incoming trunk"],
  files: {
    "guides/incoming.txt": "incoming trunk change\n",
    "guides/mixed.txt": "branch edit and trunk edit\n",
    "guides/merge.txt": "authored during the merge\n",
  },
};

// Origin publishes the story's merge while trunk has moved past its incoming
// parent. Readers can name a different published tip or add a local writer.
export function publishedTakenBranchHistory() {
  return takenBranchTrunk()
    .withRevision("branch contribution", {
      ...branchContribution,
      parents: ["take"],
    })
    .withRevision("merge trunk", mergeTrunk)
    .withBranch("main", "later trunk")
    .withBranch(branch, "merge trunk");
}

// The first file a review reads is published on the story branch, and the
// writer starts at that same revision for any later publication.
export function publishedTakenBranchWithFile(file: string, text: string) {
  return publishedTakenBranchHistory()
    .withRevision("first story file", {
      ...byYui,
      files: { [file]: text },
    })
    .withBranch(branch, "first story file")
    .withWorkspace(branch, { from: "first story file", agent: yui.agent });
}

export function takenBranchContributionHistory() {
  const workspace = takenBranchTrunk()
    .withWorkspace(branch, { from: "take", agent: yui.agent })
    .withUnpublishedRevision("branch contribution", branchContribution)
    .withUnpublishedRevision("merge trunk", mergeTrunk);
  return withLocalState(
    workspace.please(),
    { untracked: { "guides/draft.txt": "uncommitted draft\n" } },
    branch,
  );
}
