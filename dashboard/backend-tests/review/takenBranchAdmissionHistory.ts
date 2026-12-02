import { byYui } from "../../test-support/support/storyReviewTrunkAmbiguity.ts";
import { yui } from "../../test-support/support/storyReviewTrunkCommits.ts";
import { trunkModeStory } from "../../test-support/support/storyReviewTrunkMode.ts";
import { branch } from "../../test-support/support/storyReviewWorktree.ts";
import {
  publishedTakenBranchHistory,
  takenBranchContributionHistory,
} from "../../test-support/support/takenBranchContributionHistory.ts";

export const literalPath = "guides/[literal]*.txt";
export const undeliveredPath = "guides/undelivered.txt";
export const offlinePaths = [
  "guides/one.txt",
  "guides/two.txt",
  "guides/three.txt",
];

const mergeWithWriter = publishedTakenBranchHistory().withWorkspace(branch, {
  from: "merge trunk",
  agent: yui.agent,
});

export const histories = {
  trunkStory: trunkModeStory({ published: 2, unpublished: true }),
  unpublishedBranch: takenBranchContributionHistory(),
  publishedMerge: mergeWithWriter.please(),
  unpublishedSuffix: mergeWithWriter
    .withUnpublishedRevision("undelivered file", {
      ...byYui,
      files: { [undeliveredPath]: "only present locally\n" },
    })
    .please(),
  publishedLiteral: publishedTakenBranchHistory()
    .withRevision("literal file", {
      ...byYui,
      files: { [literalPath]: "first published text\n" },
    })
    .withBranch(branch, "literal file")
    .withWorkspace(branch, { from: "literal file", agent: yui.agent })
    .please(),
  publishedOfflineFiles: publishedTakenBranchHistory()
    .withRevision("three story files", {
      ...byYui,
      files: Object.fromEntries(
        offlinePaths.map((path) => [path, "story text\n"]),
      ),
    })
    .withBranch(branch, "three story files")
    .withWorkspace(branch, { from: "three story files", agent: yui.agent })
    .please(),
};
