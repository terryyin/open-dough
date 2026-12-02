// Trunk histories a CI comparison fixture (./storyCiComparisonFixture.ts)
// starts a story from, declared once and committed by the repository harness:
// a built baseline followed by planning-only revisions up to the claim, or a
// trunk opening with the paths-ignore CI workflow.

import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import {
  commitDeclaredRevision,
  declaredParents,
} from "../../../Distribution/tests/support/repository-fixture.mjs";
import type { StartOrigin } from "./startOrigin.ts";
import { dashboardDeveloper } from "./startOriginInstallation.ts";
import { push } from "./storyReviewTrunkCommits.ts";
import {
  comparisonCiWorkflow,
  comparisonWorkflow,
  comparisonWorkflowPath,
} from "./storyCiComparisonWorkflows.ts";

export const finalPlanningRevision = "plan four";

// Planning-only revisions after a built trunk revision and before the claim,
// so the baseline is a measured ancestor this many first-parent commits back.
export const planningBeforeClaim = [
  "plan one",
  "plan two",
  "plan three",
  finalPlanningRevision,
] as const;

// First-parent revisions from the built baseline to the claim's parent: the
// planning revisions and the story's initial shared commit, none of which CI
// builds.
export const laterWithoutBuildBeforeClaim = planningBeforeClaim.length + 1;

export function withPlanningBeforeClaim<Name extends string>(
  history: RepositoryBuilder<Name>,
) {
  type Planned = RepositoryBuilder<Name | (typeof planningBeforeClaim)[number]>;
  return planningBeforeClaim.reduce<Planned>(
    (planned, name, index) =>
      planned.withRevision(name, {
        message: `planning: ${name}`,
        files: { [`.planning/notes-${String(index)}.md`]: `${name}\n` },
      }),
    history,
  );
}

// A trunk whose CI workflow's paths-ignore confirms skips at planning-only
// revisions, as the observed builds ran it.
export function withComparisonCiWorkflow<Name extends string>(
  history: RepositoryBuilder<Name>,
) {
  return history.withRevision("ci workflow", {
    backlog: null,
    message: "add CI workflow with paths-ignore",
    files: { ".github/workflows/ci.yml": comparisonCiWorkflow },
  });
}

// The built baseline keeps the workflow as it ran for the observed builds.
export function withComparisonBaseline<Name extends string>(
  history: RepositoryBuilder<Name>,
) {
  return withPlanningBeforeClaim(
    history.withRevision("built baseline", {
      backlog: null,
      message: "ship a built revision",
      files: {
        "src/built.ts": "built before story\n",
        [comparisonWorkflowPath]: comparisonWorkflow,
      },
    }),
  );
}

// Publishes a declared trunk history, transported once since no reader
// observes the intermediate publications, and answers the commit each named
// revision became. `known` seeds parent names already on the origin so a
// mid-test merge can name them.
export async function publishDeclaredTrunk<Name extends string>(
  origin: StartOrigin,
  history: RepositoryBuilder<Name>,
  known: Readonly<Record<string, string>> = {},
): Promise<Record<Name, string>> {
  const commits: Record<string, string> = { ...known };
  const published = {} as Record<Name, string>;
  for (const revision of history.please().revisions) {
    const commit = await commitDeclaredRevision(
      origin.project,
      revision,
      dashboardDeveloper,
      declaredParents(revision, new Map(Object.entries(commits))),
    );
    commits[revision.name] = commit;
    published[revision.name as Name] = commit;
  }
  push(origin.project);
  return published;
}

// Publishes the comparison baseline and planning revisions on an existing
// trunk and answers the commit the built baseline became.
export async function precedeClaimWithPlanning(
  origin: StartOrigin,
): Promise<string> {
  const commits = await publishDeclaredTrunk(
    origin,
    withComparisonBaseline(makeMe.aRepository),
  );
  return commits["built baseline"];
}
