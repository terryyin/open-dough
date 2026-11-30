// Published Intent locations at a pinned revision: settings and nested files
// through the authenticated read boundary (./authenticatedRead.ts). Settings
// live in ./intentLocationsSettings.ts and file admission in
// ./intentLocationSelection.ts. Settings and listings use the same admitted
// tree as Project Intent browse.

import { agentSettingsPath } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { readingPathAt } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { textAtTree, trackedFiles } from "./gitTreeFiles.ts";
import { PinnedRecordFailure } from "./localPinnedRecords.ts";
import { publishedTree, unpublishedRevision } from "./publishedTree.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import { parsePinnedIntentRead } from "./intentReadParameters.ts";
import type { ReportedFailure } from "./readFailureMessage.ts";
import type { RefusedParameters } from "./refusedParameters.ts";
import {
  declaredLocations,
  intentLocationAnswer,
  type DeclaredLocation,
  type IntentLocation,
  type IntentSettingsProblem,
} from "./intentLocationsSettings.ts";
import {
  locationSelectsRepositoryPath,
  sourceEntriesOf,
} from "../src/intentLocationSelection.ts";

export type {
  IntentLocation,
  IntentLocationProblem,
  IntentSettingsProblem,
} from "./intentLocationsSettings.ts";

// Intent locations at a revision: null when the project has no configured
// locations or the settings are unusable; otherwise each location and the
// files its kind lists (or that location's problem). `settingsProblem`
// distinguishes malformed and unreadable settings from absence.
export type IntentLocationsAnswer = {
  readonly revision: string;
  readonly locations: null | readonly IntentLocation[];
  readonly settingsProblem?: IntentSettingsProblem;
  readonly recovery?: ReportedFailure["recovery"];
};

export type IntentLocationsRead = {
  readonly kind: "intent-locations-at";
  readonly revision: string;
};

const intentRefusal = "An Intent locations read names only a pinned revision.";

// The Intent locations read a request names, undefined when it names none.
// Other Intent values parse elsewhere; unknown Intent values are refused
// after every Intent parser (`./intentRequestedRead.ts`).
export function parseIntentLocationsRead(
  params: URLSearchParams,
): IntentLocationsRead | RefusedParameters | undefined {
  return parsePinnedIntentRead(
    params,
    "locations",
    "intent-locations-at",
    intentRefusal,
  );
}

// What an Intent locations read names as being read before any file is.
export function readingIntentLocationsOf({
  revision,
}: IntentLocationsRead): string {
  return readingPathAt(agentSettingsPath, revision);
}

async function filesUnderLocation(
  repository: string,
  tree: string,
  revision: string,
  location: DeclaredLocation,
  signal: AbortSignal,
  naming: (reading: string) => void,
): Promise<string[]> {
  if (sourceEntriesOf(location) === undefined) return [];
  naming(readingPathAt(location.path, revision));
  try {
    const paths = await trackedFiles(repository, tree, signal, location.path);
    return paths.filter((filePath) =>
      locationSelectsRepositoryPath(filePath, location),
    );
  } catch {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable", "transient");
  }
}

// Performs one Intent locations read: the configured locations and the
// nested files each selects, or not-configured / a settings problem when the
// setting is absent, malformed, or unreadable.
export async function performIntentLocationsRead(
  source: PublishedSource,
  read: IntentLocationsRead,
  signal: AbortSignal,
  naming: (reading: string) => void,
): Promise<Outcome> {
  const { revision } = read;
  naming(readingPathAt(agentSettingsPath, revision));
  const tree = await publishedTree(source, revision, signal).catch(() => {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable", "transient");
  });
  if (tree === undefined) return unpublishedRevision;
  const repository = reviewRepositoryPath(source);
  const settings = await textAtTree(
    repository,
    tree,
    agentSettingsPath,
    signal,
  );
  signal.throwIfAborted();
  if (settings.kind === "absent") {
    return answered({ revision, locations: null });
  }
  if (settings.kind === "unavailable") {
    const settingsProblem: IntentSettingsProblem = "unreadable";
    return answered({
      revision,
      locations: null,
      settingsProblem,
      recovery: "transient",
    });
  }
  const declared = declaredLocations(settings.text);
  if (declared.kind === "malformed") {
    const settingsProblem: IntentSettingsProblem = "malformed";
    return answered({ revision, locations: null, settingsProblem });
  }
  if (declared.kind === "absent") {
    return answered({ revision, locations: null });
  }
  const locations: IntentLocation[] = [];
  for (const location of declared.locations) {
    const files = await filesUnderLocation(
      repository,
      tree,
      revision,
      location,
      signal,
      naming,
    );
    locations.push(intentLocationAnswer(location, files));
  }
  return answered({ revision, locations });
}
