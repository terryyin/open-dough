// Project Intent's CI history as the local authenticated read boundary
// answers it (`../server/intentCiHistoryRead.ts`) and CI status shows it
// (`./IntentCiHistory.tsx`): the window of the project's dashboard-recorded
// trunk landings as one ordered list, oldest first, of points and gaps. A
// point is one measured build: its revision, the run attempt it was measured
// from, that attempt's start and completion, and one time under the history's
// measure (CI time without runner waits when the project read names that
// measure; CI wall time otherwise), and the landings it measures, each with
// how -- its own landed revision's build (exact), a provider-reported skip's reused
// equivalent build (equivalent), or the later trunk build a cancelled
// landing joins (later). A gap is one landing with no measurement, and why:
// pending, not measured yet, with what it waits for and the run attempt it
// waits on; or, finally, the build that measures it failed, its own build was
// cancelled with no later trunk build to stand for it, CI did not build it,
// a skip has no equivalent build with timing, the build that would stand for
// it published no CI proof or its CI proof expired or could not be read, or
// its build's attempt named no CI wall time -- with the build the gap names
// and how it stands for the landing: the build that failed or named no CI
// wall time, the build whose CI proof could not be used, or the landing's
// own cancelled build. An answer crossed a process boundary, so the page
// checks it as external input; a run link is only ever a web address.

import { z } from "zod";
import { priorBuildReferenceSchema } from "./ciPriorBuildReference.ts";
import { runIdentityShape } from "./baseCiConfirmation.ts";
import { wallTimeMs } from "./ciProofTimeWords.ts";
import { commitIdSchema } from "./launchLanding.ts";

// A run link the page may follow.
export const runUrlSchema = z.url({ protocol: /^https?$/ });

// A moment as a CI read or the dashboard named it.
const instantSchema = z.iso.datetime({ offset: true });

// The CI wall time the history measures an attempt by: the CI timing
// comparison's (`wallTimeMs`), accepted only when its start and completion
// are both valid moments and completion is at or after start. Equal
// bounds are measured zero; reversed bounds never become an invented zero.
export function historyWallTimeMs(
  startedAt: string | undefined,
  completedAt: string | undefined,
): number | undefined {
  const start = instantSchema.safeParse(startedAt);
  const completion = instantSchema.safeParse(completedAt);
  if (!start.success || !completion.success) return undefined;
  const ms = wallTimeMs(start.data, completion.data);
  return ms !== undefined &&
    Date.parse(completion.data) >= Date.parse(start.data)
    ? ms
    : undefined;
}

// How a build measures, or stands for, a landing: the landed revision's own
// build, a provider-reported skip's reused equivalent build, or the later trunk build
// a cancelled landing joins.
export const provenances = ["exact", "equivalent", "later"] as const;

export type Provenance = (typeof provenances)[number];

// A recorded trunk landing: its landed revision, when the dashboard recorded
// it, and the story it landed for, when it names one.
const landingShape = {
  revision: commitIdSchema,
  receivedAt: instantSchema,
  identity: z.string().min(1).optional(),
};

const measuredLandingSchema = z.object({
  ...landingShape,
  provenance: z.enum(provenances),
});

export type MeasuredLanding = z.infer<typeof measuredLandingSchema>;

// A run attempt the history names, and its link.
const runShape = {
  runUrl: runUrlSchema.optional(),
  ...runIdentityShape,
};

export const landedCiPointSchema = z.object({
  kind: z.literal("point"),
  // The measured build's revision.
  revision: commitIdSchema,
  ...runShape,
  startedAt: instantSchema,
  completedAt: instantSchema,
  // When the reader names the measure capability, the history's measure for
  // this point; absent for wall-time readers and for builds not yet asked.
  timeMs: z.number().nonnegative().optional(),
  // The landings it measures, oldest first.
  landings: z.array(measuredLandingSchema).min(1),
});

export type LandedCiPoint = z.infer<typeof landedCiPointSchema>;

// What a landing not measured yet waits for: a run of its own at the landed
// revision (`run`), a build that is queued or running (`build`), a later
// trunk build after its own was cancelled (`later-build`), the CI proof of
// the build that would stand for it, whose read GitHub left unanswered
// (`proof`), CI that could not be read when collection last asked (`read`),
// a position not yet established from local ancestry (`order`), or — only for
// a measure-naming project read — CI time without runner waits not yet kept
// (`time-without-runner-waits`).
export const pendingWaits = [
  "run",
  "build",
  "later-build",
  "proof",
  "read",
  "order",
  "time-without-runner-waits",
] as const;

export type PendingWait = (typeof pendingWaits)[number];

// Why a landing will not be measured: the build that measures it failed; its
// own build was cancelled or timed out with no later trunk build to stand for
// it; CI did not build it; a provider-reported skip has no equivalent build with
// timing; the build that would stand for it, with its timing, published no
// CI proof; that build's CI proof expired, or could not be read or used; its
// build's attempt named no CI wall time; or — only for a measure-naming
// project read — the kept measure is a reason there is none
// (`time-without-runner-waits`).
export const finalGapReasons = [
  "failed",
  "cancelled",
  "no-build",
  "no-equivalent",
  "no-proof",
  "expired",
  "unreadable",
  "not-recorded",
  "timing-basis",
  "time-without-runner-waits",
  "unclassified",
  "identity",
] as const;

export type FinalGapReason = (typeof finalGapReasons)[number];

const pendingGapSchema = z.object({
  kind: z.literal("gap"),
  // Not measured yet; collection asks again until it is final.
  reason: z.literal("pending"),
  waitsFor: z.enum(pendingWaits),
  ...landingShape,
  // The run attempt it waits on, when there is one.
  ...runShape,
});

export type PendingGap = z.infer<typeof pendingGapSchema>;

const finalGapSchema = z.object({
  kind: z.literal("gap"),
  reason: z.enum(finalGapReasons),
  explanation: z.string().min(1).optional(),
  ...landingShape,
  // The build the gap names, and how it stands for the landing: the build
  // that failed or named no CI wall time, the build whose CI proof could not
  // be used, or the landing's own cancelled build; none for a gap that names
  // no build.
  build: z
    .object({
      revision: commitIdSchema,
      provenance: z.enum(provenances),
      ...runShape,
    })
    .optional(),
});

export type FinalGap = z.infer<typeof finalGapSchema>;

export type LandedCiGap = PendingGap | FinalGap;

export const landedCiHistorySchema = z.object({
  reference: priorBuildReferenceSchema.optional(),
  entries: z.array(
    z.union([landedCiPointSchema, pendingGapSchema, finalGapSchema]),
  ),
});

export type LandedCiHistory = z.infer<typeof landedCiHistorySchema>;

export type LandedCiEntry = LandedCiHistory["entries"][number];

// When an entry stands in the history: a point at its build's start, a gap
// when the dashboard recorded its landing.
export const entryDate = (entry: LandedCiEntry): string =>
  entry.kind === "point" ? entry.startedAt : entry.receivedAt;

// One entry among the history's entries: a point by the build it measures,
// its revision and the run attempt it was measured from; a gap by its landed
// revision and when that landing was recorded.
export const landedCiEntryKey = (entry: LandedCiEntry): string =>
  entry.kind === "point"
    ? [
        "point",
        entry.revision,
        entry.runId,
        entry.runAttempt,
        entry.adapterAttempt?.attemptId,
      ].join("#")
    : ["gap", entry.revision, entry.receivedAt].join("#");

// A point as a history shows it: with one time under that history's measure
// (CI time without runner waits for a measure-naming project read; CI wall
// time for Done and other wall-time reads), which every point the boundary
// answers has.
export type MeasuredPoint = LandedCiPoint & { readonly timeMs: number };

export type MeasuredEntry = MeasuredPoint | LandedCiGap;

export type MeasuredHistory = {
  readonly entries: readonly MeasuredEntry[];
  readonly reference?: LandedCiHistory["reference"];
};

export const isPoint = (entry: MeasuredEntry): entry is MeasuredPoint =>
  entry.kind === "point";

// A point's time under the history's measure: the named
// measure's milliseconds when present, otherwise CI wall time from the
// attempt's start and completion. Undefined when a point has none, as no
// answer of the boundary's does, so a time is never invented.
export function measuredEntryOf(
  entry: LandedCiEntry,
): MeasuredEntry | undefined {
  if (entry.kind === "gap") return entry;
  const timeMs =
    entry.timeMs ?? historyWallTimeMs(entry.startedAt, entry.completedAt);
  return timeMs === undefined ? undefined : { ...entry, timeMs };
}

export function measuredHistoryOf(
  history: LandedCiHistory,
): MeasuredHistory | undefined {
  const entries: MeasuredEntry[] = [];
  for (const entry of history.entries) {
    const measured = measuredEntryOf(entry);
    if (measured === undefined) return undefined;
    entries.push(measured);
  }
  return {
    entries,
    ...(history.reference === undefined
      ? {}
      : { reference: history.reference }),
  };
}
