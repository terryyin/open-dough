// Decide which observation and optional build `keepLandedCiResolution`
// writes: pending-order demotion when a would-measure build lacks order,
// and whether a held final stays or a pending observation, or one resting on
// a skip without provider evidence, may be replaced.

import { isDeepStrictEqual } from "node:util";
import { withRefreshedAttemptTiming } from "./landedCiTimingBasis.ts";
import type { ProjectHistory } from "./landedCiHistoryStore.ts";
import { hasLandingOrder, measuredBuildOf } from "./landedCiMeasuredBuilds.ts";
import { skipWithoutProviderEvidence } from "./landedCiProviderSkip.ts";
import type { KeptBuild, Observation } from "./landedCiObservation.ts";

export type KeepResolutionDecision =
  | { kind: "hold" }
  | {
      kind: "replace";
      observed: Observation;
      build?: readonly [string, KeptBuild];
    };

export function keepResolutionDecision(
  project: ProjectHistory,
  landingRevision: string,
  held: Observation | undefined,
  kept: {
    readonly observed: Observation;
    readonly build?: readonly [string, KeptBuild];
  },
): KeepResolutionDecision {
  if (held?.kind === "build" && kept.build?.[0] === held.build) {
    const previous = project.builds[held.build];
    const refreshed = withRefreshedAttemptTiming(previous, kept.build[1]);
    if (previous !== undefined && refreshed !== previous)
      return {
        kind: "replace",
        observed: held,
        build: [held.build, refreshed],
      };
  }
  const wouldMeasure =
    kept.build !== undefined &&
    measuredBuildOf(
      {
        ...project,
        builds: { ...project.builds, [kept.build[0]]: kept.build[1] },
      },
      kept.observed,
    ) !== undefined;
  const { observed, build } =
    wouldMeasure && !hasLandingOrder(project, landingRevision)
      ? {
          observed: { kind: "pending" as const, waitsFor: "order" as const },
          build: undefined,
        }
      : kept;
  // Pending observations and skips without provider evidence may change;
  // other held finals stay as they were.
  if (
    held !== undefined &&
    !skipWithoutProviderEvidence(held) &&
    (held.kind !== "pending" || isDeepStrictEqual(held, observed))
  )
    return { kind: "hold" };
  return build === undefined
    ? { kind: "replace", observed }
    : { kind: "replace", observed, build };
}
