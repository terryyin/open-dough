// Done Story Branch history for Intent's CI timing comparison, with Actions
// runs and entry proofs tied to the three comparison endpoints.

import type { Page } from "@playwright/test";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { publishCommittedOrigin } from "../committedOrigin.ts";
import {
  advanceAfterCompletion,
  claimant,
  storyBranch,
} from "./completedStoryThroughInterleaving.ts";
import { comparedStoryBranchCompletionOntoTip } from "./intentCompletedHistory.ts";
import { queuedIdentity, type StartOrigin } from "./startOrigin.ts";
import { withComparisonBaseline } from "./storyCiComparisonBaseline.ts";
import {
  laterWithoutBuildBeforeClaim,
  serveActionsFor,
  wall,
  type StoryCiComparisonSetup,
} from "./storyCiComparisonFixture.ts";
import { defaultMixedProofs } from "./storyCiComparisonEntryProofs.ts";

export function comparedStoryBranchRepository(
  variant?: "own-conflict-extra" | "non-owning-story-file",
) {
  return comparedStoryBranchCompletionOntoTip(
    variant,
    withComparisonBaseline(queuedReadyRepository()),
  )
    .withRevision("advance after completion", advanceAfterCompletion)
    .withBranch("main", "advance after completion")
    .please();
}

export function comparedStoryHistory(origin: StartOrigin) {
  return {
    completion: origin.revision("completion"),
    baseline: origin.revision("built baseline"),
    branchSide: origin.revision("branch completion"),
    verifiedTrunk: origin.revision("advance after completion"),
    laterWithoutBuild: laterWithoutBuildBeforeClaim,
    agent: claimant.agent,
    branch: storyBranch,
  };
}

export async function serveComparedStoryBranch(
  page: Page,
  origin: StartOrigin,
): Promise<StoryCiComparisonSetup> {
  const history = comparedStoryHistory(origin);
  const { baseline, branchSide, completion, verifiedTrunk } = history;
  const committed = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: verifiedTrunk,
    repository: "terryyin/open-dough",
    follows: true,
    realHistory: true,
  });

  const actions = serveActionsFor(
    committed,
    {
      [baseline]: [
        wall(baseline, 101, "2026-11-05T12:00:00Z", "2026-11-05T12:03:00Z"),
      ],
      [branchSide]: [
        wall(branchSide, 102, "2026-11-05T13:00:00Z", "2026-11-05T13:03:20Z"),
      ],
      [completion]: [
        wall(completion, 103, "2026-11-05T14:00:00Z", "2026-11-05T14:04:00Z"),
      ],
    },
    defaultMixedProofs({ baseline, branchSide, completion }),
  );
  return { identity: queuedIdentity, ...history, ...actions };
}
