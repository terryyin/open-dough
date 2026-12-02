// Done Story Branch publishers for Intent CI comparison Landed equivalent-
// build cases (../../../e2e/intent/intent-ci-comparison-skipped-landed.spec.ts): a
// planning-only landing with parent proof and the same without parent proof.
// The declared history also covers a code landing with no run
// (./missingLandedRun.ts).
import type { Page } from "@playwright/test";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { publishCommittedOrigin } from "../committedOrigin.ts";
import {
  advanceAfterCompletion,
  author,
  claimant,
  freshYuiCompletion,
  storyBranch,
  yuiClaim,
} from "./completedStoryThroughInterleaving.ts";
import type { StartOrigin } from "./startOrigin.ts";
import { queuedIdentity } from "./startOrigin.ts";
import { withComparisonCiWorkflow } from "./storyCiComparisonBaseline.ts";
import {
  serveActionsFor,
  wall,
  type StoryCiComparisonSetup,
} from "./storyCiComparisonFixture.ts";
import {
  mixedEntrySummary,
  proofRun,
  type ComparisonProofServe,
} from "./storyCiComparisonEntryProofs.ts";

export type SkippedLandingSetup = StoryCiComparisonSetup & {
  readonly landingMerge: string;
  readonly trunkSide: string;
  readonly claim: string;
  readonly olderBaseline: string;
};

// Trunk-first landing with no run at the merge. A planning-only landing may
// reuse the first parent's build, while a code landing has no equivalent.
export function unbuiltStoryLandingRepository(
  branchChange: "planning" | "code",
  base: RepositoryBuilder<string> = queuedReadyRepository(),
) {
  const completion = freshYuiCompletion();
  const branchFiles =
    branchChange === "planning"
      ? { ".planning/landing-note.md": "docs-only landing\n" }
      : { "dashboard/landed.ts": "code at landing\n" };
  return withComparisonCiWorkflow(base)
    .withRevision("built baseline", {
      message: "ship a built revision",
      files: { "src/built.ts": "built before story\n" },
    })
    .withRevision("claim", yuiClaim(storyBranch))
    .withRevision("branch tip", {
      message:
        branchChange === "planning"
          ? "planning-only branch tip"
          : "code change on branch",
      author,
      files: branchFiles,
    })
    .withRevision("trunk side", {
      parents: ["claim"],
      message: "trunk build at landing parent",
      files: { "src/built.ts": "trunk parent before landing\n" },
    })
    .withRevision("landing merge", {
      parents: ["trunk side", "branch tip"],
      message: "Merge branch into trunk",
      author,
      committer: author,
      files: {
        "src/built.ts": "trunk parent before landing\n",
        ...branchFiles,
      },
    })
    .withRevision("completion", {
      ...completion,
      parents: ["landing merge"],
      author,
    })
    .withRevision("advance after completion", advanceAfterCompletion)
    .withBranch("main", "advance after completion")
    .please();
}

export function unbuiltStoryLanding(origin: StartOrigin) {
  const olderBaseline = origin.revision("built baseline");
  return {
    identity: queuedIdentity,
    completion: origin.revision("completion"),
    landingMerge: origin.revision("landing merge"),
    trunkSide: origin.revision("trunk side"),
    claim: origin.revision("claim"),
    olderBaseline,
    baseline: olderBaseline,
    branchSide: origin.revision("branch tip"),
    verifiedTrunk: origin.revision("advance after completion"),
    laterWithoutBuild: 0,
    agent: claimant.agent,
    branch: storyBranch,
  };
}

async function serveLandingWithoutRun(
  page: Page,
  origin: StartOrigin,
  parentProof: "summary" | "none",
): Promise<SkippedLandingSetup> {
  const setup = unbuiltStoryLanding(origin);
  const { olderBaseline, trunkSide, branchSide, landingMerge, completion } =
    setup;
  const committed = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: setup.verifiedTrunk,
    repository: "terryyin/open-dough",
    follows: true,
    realHistory: true,
  });

  const parentProofServe: ComparisonProofServe =
    parentProof === "summary"
      ? {
          kind: "summary",
          artifactId: 1201,
          summary: mixedEntrySummary(proofRun(201, trunkSide), "landed"),
        }
      : { kind: "none" };

  const actions = serveActionsFor(
    committed,
    {
      [olderBaseline]: [
        wall(
          olderBaseline,
          101,
          "2026-11-05T12:00:00Z",
          "2026-11-05T12:03:00Z",
        ),
      ],
      [trunkSide]: [
        wall(trunkSide, 201, "2026-11-05T13:30:00Z", "2026-11-05T13:35:00Z"),
      ],
      [branchSide]: [
        wall(branchSide, 102, "2026-11-05T13:00:00Z", "2026-11-05T13:03:20Z"),
      ],
      [landingMerge]: [],
      [completion]: [
        wall(completion, 103, "2026-11-05T14:00:00Z", "2026-11-05T14:04:00Z"),
      ],
    },
    {
      101: {
        kind: "summary",
        artifactId: 1001,
        summary: mixedEntrySummary(proofRun(101, olderBaseline), "baseline"),
      },
      102: {
        kind: "summary",
        artifactId: 1002,
        summary: mixedEntrySummary(proofRun(102, branchSide), "branch"),
      },
      201: parentProofServe,
      103: {
        kind: "summary",
        artifactId: 1003,
        summary: mixedEntrySummary(proofRun(103, completion), "landed"),
      },
    },
  );
  return {
    ...setup,
    ...actions,
  };
}

export async function serveSkippedPlanningLanding(
  page: Page,
  origin: StartOrigin,
): Promise<SkippedLandingSetup> {
  return serveLandingWithoutRun(page, origin, "summary");
}

export async function serveSkippedLandingWithoutProof(
  page: Page,
  origin: StartOrigin,
): Promise<SkippedLandingSetup> {
  return serveLandingWithoutRun(page, origin, "none");
}
