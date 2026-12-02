// Publication steps that advance an existing readiness repo at the observed
// step: declared backlog membership, assessed-content change and a fresh
// CLI review. Builders stay in storyReadinessFixture.ts.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  commitPaths,
  recordAssessed,
  writePlanning,
} from "./storyReadinessCli.ts";
import {
  openDoughProductBacklog,
  planBlockedPath,
  planReadyPath,
  plannedReady,
  plannedBlocked,
  type ReadinessRepo,
  seedRelative,
} from "./storyReadinessFixture.ts";

// Published Open Dough membership a step declares, committed alone so the
// seed's other changes stay unpublished.
type OpenDoughMembership = Parameters<typeof openDoughProductBacklog>;

// The Taken story's backlog plan link that agrees with its story-state, and
// membership carrying it with all three stories or without the unrefined one.
export const agreeingTakenPlan = {
  label: "plan",
  target: planReadyPath,
} as const;
export const agreeingMembership: OpenDoughMembership = [agreeingTakenPlan];
export const agreeingMembershipWithoutUnrefined: OpenDoughMembership = [
  agreeingTakenPlan,
  { includeUnrefined: false },
];

export function publishOpenDoughMembership(
  repo: ReadinessRepo,
  membership: OpenDoughMembership,
  message: string,
): string {
  writePlanning(
    repo.directory,
    "PRODUCT-BACKLOG.md",
    openDoughProductBacklog(...membership),
  );
  const next = commitPaths(
    repo.directory,
    [".planning/PRODUCT-BACKLOG.md"],
    message,
  );
  repo.advanceTo(next);
  return next;
}

// Publishes assessed-content change without re-recording assessment. Shared
// seed digest shifts for every assessed story in that file.
export function publishAssessedContentChange(repo: ReadinessRepo): string {
  const seedPath = join(repo.directory, ".planning", seedRelative);
  const current = readFileSync(seedPath, "utf8");
  // Shared seed context is part of every story's basis, so both assessed
  // stories need reassessment; a sibling-only edit would not affect them.
  writeFileSync(
    seedPath,
    current.replace(
      "Shared scope for three stories in one seed.",
      "Shared scope for three stories in one seed. Assessed scope changed " +
        "without a fresh assessment.",
    ),
    "utf8",
  );
  const next = commitPaths(
    repo.directory,
    [`.planning/${seedRelative}`],
    "Change assessed seed content without reassessment",
  );
  repo.advanceTo(next);
  return next;
}

// A real preparation review records the current digests through the CLI.
export function publishFreshAssessment(repo: ReadinessRepo): string {
  for (const [story, plan, assessment, reasons] of [
    [plannedReady, planReadyPath, "ready", []],
    [
      plannedBlocked,
      planBlockedPath,
      "not-ready",
      ["A blocking decision remains in the plan."],
    ],
  ] as const) {
    const preparation = makeMe.aStoryPreparation
      .with({
        refinement: "refined",
        approach: "planned",
        plan: `../${plan}`,
        assessment,
        reasons,
      })
      .please();
    recordAssessed(repo.directory, story, preparation);
  }
  const next = commitPaths(
    repo.directory,
    [`.planning/${seedRelative}`],
    "Review current changed content",
  );
  repo.advanceTo(next);
  return next;
}
