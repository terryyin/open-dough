// Negotiation for the existing Intent CI history read.
import { z } from "zod";
import { historyGlance } from "../src/ciHistoryGlanceCapability.ts";
import { historyMeasure } from "../src/ciHistoryMeasureCapability.ts";
import {
  historyEvidence,
  historyObservationSchema,
} from "../src/projectCiHistory.ts";
import { parseSafeRepositoryPath } from "./reachablePaths.ts";
import {
  isPinnedRevision,
  refused,
  type RefusedParameters,
} from "./refusedParameters.ts";

type ProjectHistoryRead =
  | {
      readonly measure?: typeof historyMeasure.value;
      readonly history?: never;
      readonly observation?: never;
      readonly entry?: never;
    }
  | {
      readonly measure: typeof historyMeasure.value;
      readonly history: typeof historyGlance.value;
      readonly observation?: never;
      readonly entry?: never;
    }
  | {
      readonly measure: typeof historyMeasure.value;
      readonly history: typeof historyEvidence.value;
      readonly observation: string;
      readonly entry?: string;
    };

export type IntentCiHistoryRead = {
  readonly kind: "intent-ci-history";
  readonly gapReasons?: "timing-basis";
} & (
  | (ProjectHistoryRead & {
      readonly scope?: never;
      readonly revision?: never;
      readonly through?: never;
    })
  | {
      readonly measure?: never;
      readonly history?: typeof historyGlance.value;
      readonly observation?: never;
      readonly entry?: never;
      readonly scope?: string;
      readonly revision: string;
      readonly through: string;
    }
);

const historyRefusal =
  "A CI wall time history read names only the Intent request.";

// The CI wall time history read a request names, undefined when it names
// none.
export function parseIntentCiHistoryRead(
  params: URLSearchParams,
): IntentCiHistoryRead | RefusedParameters | undefined {
  if (params.get("intent") !== "ci-history") return undefined;
  const gapReasons = params.get("gap-reasons");
  if (
    params.has("gap-reasons") &&
    (params.getAll("gap-reasons").length !== 1 ||
      gapReasons !== "timing-basis" ||
      params.has("scope"))
  )
    return refused(historyRefusal);
  const vocabulary =
    gapReasons === "timing-basis" ? ({ gapReasons } as const) : {};
  if (params.has("scope") || params.has("revision") || params.has("through")) {
    const names = [
      "intent",
      "revision",
      "through",
      ...(params.has("gap-reasons") ? ["gap-reasons"] : []),
      ...(params.has(historyGlance.name) ? [historyGlance.name] : []),
      ...(params.has("scope") ? ["scope"] : []),
    ];
    const glance = params.get(historyGlance.name);
    const scope = params.has("scope")
      ? parseSafeRepositoryPath(params.get("scope") ?? "")
      : undefined;
    const revision = params.get("revision");
    const through = params.get("through");
    if (
      names.some((name) => params.getAll(name).length !== 1) ||
      [...params.keys()].some(
        (name) => name !== "source" && !names.includes(name),
      ) ||
      (params.has("scope") && scope === undefined) ||
      (glance !== null && glance !== historyGlance.value) ||
      !isPinnedRevision(revision) ||
      !z.iso.datetime({ offset: true }).safeParse(through).success ||
      through === null
    )
      return refused(
        "A selected CI history read names one published landing revision and date, and optionally one repository scope.",
      );
    return {
      kind: "intent-ci-history",
      ...vocabulary,
      ...(glance === null ? {} : { history: historyGlance.value }),
      ...(scope === undefined ? {} : { scope }),
      revision,
      through,
    };
  }
  const measure = params.get(historyMeasure.name);
  if (
    params.has(historyMeasure.name) &&
    (params.getAll(historyMeasure.name).length !== 1 ||
      measure !== historyMeasure.value)
  )
    return refused(historyRefusal);
  const history = params.get(historyGlance.name);
  const observation = params.get(historyEvidence.observation);
  const entry = params.get(historyEvidence.entry);
  const names = [
    "intent",
    ...(params.has("gap-reasons") ? ["gap-reasons"] : []),
    ...(params.has(historyMeasure.name) ? [historyMeasure.name] : []),
    ...(history === null ? [] : [historyGlance.name]),
    ...(observation === null ? [] : [historyEvidence.observation]),
    ...(entry === null ? [] : [historyEvidence.entry]),
  ];
  if (
    names.some((name) => params.getAll(name).length !== 1) ||
    [...params.keys()].some(
      (name) => name !== "source" && !names.includes(name),
    )
  )
    return refused(historyRefusal);

  const project = { kind: "intent-ci-history", ...vocabulary } as const;
  if (history === null && observation === null && entry === null)
    return measure === historyMeasure.value ? { ...project, measure } : project;
  if (measure === historyMeasure.value) {
    if (
      history === historyGlance.value &&
      observation === null &&
      entry === null
    )
      return { ...project, measure, history };
    if (
      history === historyEvidence.value &&
      observation !== null &&
      entry !== "" &&
      historyObservationSchema.safeParse(observation).success
    )
      return {
        ...project,
        measure,
        history,
        observation,
        ...(entry === null ? {} : { entry }),
      };
  }
  return refused(historyRefusal);
}
