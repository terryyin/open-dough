import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { ListedRun } from "./baseCiNearest.ts";
import type { RevisionCiLookup } from "./baseCiRevisionNearest.ts";
import type { RevisionCiProviders } from "./baseCiRevisionLookupSource.ts";
import type { readCiProofArtifact } from "./ciProofArtifact.ts";
import {
  comparisonBuildSource,
  type ComparisonBuildSource,
} from "./comparisonBuildSource.ts";
import { lookupContext } from "./intentCiComparisonSlots.ts";
import type { TrunkRead } from "./landedCiResolution.ts";
import type { GitCall } from "./gitRunner.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { verifiedSnapshot } from "./verifiedBranchHistory.ts";

// One project's CI as a pass reads it: the Landed rule's lookup over the
// project's own CI read, with each revision's runs listed once in the pass,
// or that the CI could not be read.
export type PassRead =
  | { readonly kind: "unread" }
  | {
      readonly kind: "read";
      readonly builds: ComparisonBuildSource;
    };

export function landedCiReadSignal(stopped: AbortSignal): AbortSignal {
  return AbortSignal.any([stopped, AbortSignal.timeout(readWaitLimitMs)]);
}

// The lookup with each revision's runs listed once.
function listingOnce(lookup: RevisionCiLookup): RevisionCiLookup {
  const listed = new Map<string, Promise<readonly ListedRun[]>>();
  return {
    ...lookup,
    listRunsAt: (sha) => {
      const known = listed.get(sha);
      if (known !== undefined) return known;
      const runs = lookup.listRunsAt(sha);
      listed.set(sha, runs);
      return runs;
    },
  };
}

// The project's verified trunk for one pass through the server's shared
// refresh, checked when the first new judgment asks for it and bounded by the
// pass's stop; none when it could not be verified.
export function passTrunk(
  source: PublishedSource,
  refresh: Pick<ProjectRefresh, "pinned" | "trunks">,
  stopped: AbortSignal,
): TrunkRead {
  let checked: Promise<string | undefined> | undefined;
  return () => {
    checked ??= verifiedSnapshot(
      source,
      refresh,
      landedCiReadSignal(stopped),
    ).then(
      (snapshot) => snapshot?.trunk,
      () => undefined,
    );
    return checked;
  };
}

// The project's CI read for one pass, made when first asked for, so a pass
// that resolves no landing of the project asks its CI nothing. Settings and
// adapter commands stay in the execution checkout.
export function passRead(
  source: PublishedSource,
  checkout: string,
  stopped: AbortSignal,
  {
    providers,
    readArtifact,
    git,
  }: {
    providers?: RevisionCiProviders;
    readArtifact?: typeof readCiProofArtifact;
    // Selection's Git, given the pass signal; the settings checkout's when
    // absent.
    git?: (signal: AbortSignal) => GitCall;
  } = {},
): () => Promise<PassRead> {
  let made: Promise<PassRead> | undefined;
  const make = async (): Promise<PassRead> => {
    const signal = landedCiReadSignal(stopped);
    const evidence = await lookupContext(source, signal, undefined, {
      settings: checkout,
      ...(git === undefined ? {} : { git: git(signal) }),
      ...(providers === undefined ? {} : { providers }),
    });
    if ("unavailable" in evidence) return { kind: "unread" };
    const { call, workflow, lookupOrGap } = evidence;
    if ("state" in lookupOrGap) return { kind: "unread" };
    return {
      kind: "read",
      builds: comparisonBuildSource(listingOnce(lookupOrGap), call, workflow, {
        repository: source.repository,
        signal,
        ...(readArtifact === undefined ? {} : { read: readArtifact }),
      }),
    };
  };
  return () => {
    made ??= make();
    return made;
  };
}
