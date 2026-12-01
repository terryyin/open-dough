// Project Intent reads the chart and prior-build figures first. Evidence can
// be read for precisely the ordered observation the chart displays.
import { z } from "zod";
import {
  priorBuildFiguresSchema,
  type PriorBuildFigures,
} from "./ciPriorBuildReference.ts";
import {
  landedCiHistorySchema,
  type MeasuredEntry,
  type MeasuredHistory,
} from "./landedCiHistory.ts";

export const historyEvidence = {
  value: "evidence",
  observation: "observation",
  entry: "entry",
} as const;

export const historyObservationSchema = z.hash("sha256");

export const projectCiHistoryGlanceSchema = landedCiHistorySchema.extend({
  observation: historyObservationSchema,
  reference: priorBuildFiguresSchema.optional(),
});

export const projectCiHistoryEvidenceSchema = landedCiHistorySchema.extend({
  observation: historyObservationSchema,
});

export const projectCiHistoryEntryEvidenceSchema = z.object({
  observation: historyObservationSchema,
  entry: landedCiHistorySchema.shape.entries.element,
});

export type ProjectCiHistoryEntryEvidence = z.infer<
  typeof projectCiHistoryEntryEvidenceSchema
>;

export type ProjectCiHistoryGlance = z.infer<
  typeof projectCiHistoryGlanceSchema
>;

export type ProjectCiHistory = {
  readonly observation: string;
  readonly entries: readonly MeasuredEntry[];
  readonly reference?: PriorBuildFigures | undefined;
};

export type ProjectCiHistoryEvidence = MeasuredHistory & {
  readonly observation: string;
};

export const changedHistoryObservation =
  "The collected CI history changed. Check again to read its evidence.";
