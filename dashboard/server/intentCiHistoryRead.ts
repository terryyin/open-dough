// Local collected project/scoped history. The shared retained window and
// accepted landing ancestry determine its cohort; browsing acquires no CI.
// A selected or scoped read naming the glance capability answers the glance
// projection of its default answer (`./ciHistoryGlance.ts`).

import {
  readingCiHistoryOf,
  readingCiScopeHistoryOf,
} from "../src/authenticatedReadRules.ts";
import { historyEndpointOf } from "./ciHistoryEndpoint.ts";
import { scopeHistoryOf } from "./ciScopeHistory.ts";
import { historyGlance } from "../src/ciHistoryGlanceCapability.ts";
import { historyMeasure } from "../src/ciHistoryMeasureCapability.ts";
import {
  doneWallTimeGlanceOf,
  scopeHistoryGlanceOf,
} from "./ciHistoryGlance.ts";
import { readLandingOrder } from "./launchLandingGit.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  measureReferenceOf,
  wallTimeReferenceOf,
} from "./ciWallTimeReference.ts";
import { historyEntries } from "./landedCiHistoryEntries.ts";
import { readableHistoryEntries } from "./ciHistoryGapVocabulary.ts";
import {
  readLandedCiHistory,
  type ProjectHistory,
} from "./landedCiHistoryStore.ts";
import {
  mostCompleteLandingOrder,
  windowedHistory,
} from "./landedCiMeasuredBuilds.ts";
import { answered, type Outcome } from "./readOutcome.ts";

import type { IntentCiHistoryRead } from "./intentCiHistoryAdmission.ts";
import { answerProjectCiHistory } from "./projectCiHistoryRead.ts";

export {
  parseIntentCiHistoryRead,
  type IntentCiHistoryRead,
} from "./intentCiHistoryAdmission.ts";

// What a CI wall time history read names as being read.
export function readingIntentCiHistoryOf(
  source: PublishedSource,
  read?: IntentCiHistoryRead,
): string {
  return read?.scope === undefined
    ? readingCiHistoryOf(source.repository)
    : readingCiScopeHistoryOf(source.repository, read.scope, read.revision);
}

// The wall-time history at an exact Done endpoint: its availability there,
// the readable entries, and the prior-build reference through it.
export function doneWallTimeHistoryOf(
  history: ProjectHistory,
  revision: string,
  order: readonly string[] | undefined,
  gapReasons?: "timing-basis",
) {
  const { availability } = historyEndpointOf(history, revision, order);
  return {
    selectedRevision: revision,
    availability,
    entries: readableHistoryEntries(historyEntries(history), gapReasons),
    reference: wallTimeReferenceOf(history, revision, order),
  };
}

export async function performIntentCiHistoryRead(
  source: PublishedSource,
  read?: IntentCiHistoryRead,
  // The requesting checkout and the machine home whose history is read.
  reading: {
    readonly signal?: AbortSignal | undefined;
    readonly localRepository?: string | undefined;
    readonly home?: string | undefined;
  } = {},
): Promise<Outcome> {
  const stored = await readLandedCiHistory(source.id, reading.home);
  if (stored === undefined)
    return {
      kind: "failed",
      message:
        "The collected CI history could not be read. Retry the local history read.",
      retryAfterSeconds: undefined,
      recovery: undefined,
    };
  const retained = Object.values(stored.landings);
  const localOrder = await readLandingOrder(
    [
      ...retained.flatMap((landing) =>
        landing.repository === undefined ? [] : [landing.repository],
      ),
      ...(reading.localRepository === undefined
        ? []
        : [reading.localRepository]),
    ],
    [
      ...retained.map((landing) => landing.revision),
      ...Object.values(stored.builds).map((build) => build.revision),
    ],
    read?.revision,
    reading.signal,
  );
  const order =
    mostCompleteLandingOrder(
      retained,
      [localOrder, stored.trunkOrder],
      read?.revision,
    ) ??
    localOrder ??
    stored.trunkOrder;
  const history =
    order === undefined
      ? stored
      : windowedHistory({ ...stored, trunkOrder: [...order] });
  const glance = read?.history === historyGlance.value;
  if (read?.scope !== undefined) {
    const scoped = scopeHistoryOf(
      history,
      read.scope,
      { revision: read.revision, at: read.through },
      order,
    );
    return answered(glance ? scopeHistoryGlanceOf(scoped) : scoped);
  }
  if (read?.revision !== undefined) {
    const done = doneWallTimeHistoryOf(
      history,
      read.revision,
      order,
      read.gapReasons,
    );
    return answered(glance ? doneWallTimeGlanceOf(done) : done);
  }
  return answerProjectCiHistory(source, read, {
    entries: readableHistoryEntries(
      historyEntries(history, read?.measure),
      read?.gapReasons,
      read?.measure,
    ),
    reference:
      read?.measure === historyMeasure.value
        ? measureReferenceOf(history, undefined, order)
        : wallTimeReferenceOf(history, undefined, order),
  });
}
