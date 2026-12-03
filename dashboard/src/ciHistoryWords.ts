// Words of Project Intent's CI history (`./IntentCiHistory.tsx`) and the Done
// wall-time history that shares them: how many measured builds it shows, a
// build's or landing's date as the reader's clock has it, a point's time under
// the history's measure in whole seconds, as the story CI comparison words a
// build's (`./storyCiComparisonWording.ts`), how a build stands for the
// landings it names -- the landed revision's own build and a later trunk build
// in the comparison's words, a provider-reported skip's equivalent build in the
// story's "reused equivalent", where the comparison says "equivalent build",
// with the build's revision -- each landing named by its landed revision and
// the story it landed for, why a gap has no measurement, as not yet or as
// never, and the run attempt a point was measured from or a gap names, as
// Proof names one (`./CiEvidenceLabels.tsx`). Revisions are kept apart in the
// words so the page can set them as code; the chart's hover gives the same
// words as plain text. Project CI status measure titles live with the measure
// capability (`./ciHistoryMeasureCapability.ts`); Done keeps wall-time history
// titles of its own.

import type { BaseCiRunIdentity } from "./baseCiConfirmation.ts";
import { shortSha } from "./baseCiWording.ts";
import { adapterAttemptWords, runAttemptWords } from "./CiEvidenceLabels.tsx";
import { wholeSecondWords } from "./ciProofTimeWords.ts";
import {
  provenances,
  type LandedCiPoint,
  type MeasuredLanding,
  type MeasuredPoint,
  type Provenance,
} from "./landedCiHistory.ts";

const buildDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

// "1 measured build", "4 measured builds".
export function measuredBuildsWords(count: number): string {
  return `${String(count)} measured build${count === 1 ? "" : "s"}`;
}

// The day a build started, or a landing was recorded, on the reader's clock:
// "Nov 5".
export function buildDateWords(at: string): string {
  return buildDate.format(new Date(at));
}

// A point's time under the history's measure: "6 min 5 s".
export function pointTimeWords(point: MeasuredPoint): string {
  return wholeSecondWords(point.timeMs);
}

// Words that name revisions: each revision apart, for the page to set as
// code.
export type HistoryWords = readonly (string | { readonly revision: string })[];

// The words as plain text, each revision by its short form.
export function plainWords(words: HistoryWords): string {
  return words
    .map((part) => (typeof part === "string" ? part : shortSha(part.revision)))
    .join("");
}

// A landing by its landed revision and the story it landed for, when it
// names one: "a1b2c3d (SEED-285#see-landed-ci-wall-time-history)".
export function landingWords(
  landing: Pick<MeasuredLanding, "revision" | "identity">,
): HistoryWords {
  return landing.identity === undefined
    ? [{ revision: landing.revision }]
    : [{ revision: landing.revision }, ` (${landing.identity})`];
}

const conjunction = new Intl.ListFormat("en", { type: "conjunction" });

// "a", "a and b", "a, b, and c".
function listWords(items: readonly HistoryWords[]): HistoryWords {
  return conjunction
    .formatToParts([...items.keys()].map(String))
    .flatMap((part) =>
      part.type === "element"
        ? (items[Number(part.value)] ?? [])
        : [part.value],
    );
}

// How each kind of build stands for its landings.
const provenanceWordsOf: Readonly<Record<Provenance, string>> = {
  exact: "exact revision",
  equivalent: "reused equivalent",
  later: "later trunk build",
};

// The landing a Done story's histories read through, as their readouts and
// chart marks name it.
export const selectedLandingWords = "Selected landing";

// A selected measurement's brief status when another build stands for its
// landing, in a history readout and its compact metrics.
export const standInBuildWords: Readonly<
  Record<Exclude<Provenance, "exact">, string>
> = {
  equivalent: "Reused equivalent first-parent build",
  later: "Later trunk build, includes later changes",
};

// How a build stands for `landings`: "exact revision a1b2c3d (SEED-9#e)" for
// the landed revisions' own; "reused equivalent a1b2c3d for b2c3d4e
// (SEED-9#r1)" or "later trunk build d6e7f8a for d4e5f6a (SEED-9#f)" with
// the build's revision otherwise.
export function standsForWords(
  provenance: Provenance,
  buildRevision: string,
  landings: readonly Pick<MeasuredLanding, "revision" | "identity">[],
): HistoryWords {
  const named = listWords(landings.map(landingWords));
  return provenance === "exact"
    ? [`${provenanceWordsOf.exact} `, ...named]
    : [
        `${provenanceWordsOf[provenance]} `,
        { revision: buildRevision },
        " for ",
        ...named,
      ];
}

// Everything a point stands for, by how: the landed revisions' own build
// first, then a reused equivalent, then a later trunk build, joined by " · ".
export function pointLandingsWords(point: LandedCiPoint): HistoryWords {
  return provenances
    .flatMap((provenance) => {
      const landings = point.landings.filter(
        (landing) => landing.provenance === provenance,
      );
      return landings.length === 0
        ? []
        : [standsForWords(provenance, point.revision, landings)];
    })
    .flatMap((words, index) => (index === 0 ? words : [" · ", ...words]));
}

export { gapReasonWords } from "./ciHistoryGapWords.ts";

// "Run 41 · attempt 1", or a CI adapter's "Attempt 9f1c"; undefined when the
// build's CI read named neither.
export function historyAttemptWords(
  run: BaseCiRunIdentity,
): string | undefined {
  const { runId, runAttempt, adapterAttempt } = run;
  if (adapterAttempt !== undefined)
    return adapterAttemptWords(adapterAttempt.attemptId);
  if (runId !== undefined && runAttempt !== undefined)
    return runAttemptWords(runId, runAttempt);
  return undefined;
}
