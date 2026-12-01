// The project projections share the full ordered history, including the
// evidence that can change while the compact chart remains the same.
import { createHash } from "node:crypto";
import {
  landedCiEntryKey,
  type LandedCiHistory,
} from "../src/landedCiHistory.ts";
import {
  changedHistoryObservation,
  historyEvidence,
  type ProjectCiHistoryGlance,
} from "../src/projectCiHistory.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  historyGlanceEntryOf,
  priorBuildFiguresOf,
} from "./ciHistoryGlance.ts";
import type { IntentCiHistoryRead } from "./intentCiHistoryAdmission.ts";
import { answered, type Outcome } from "./readOutcome.ts";

export function answerProjectCiHistory(
  source: PublishedSource,
  read: IntentCiHistoryRead | undefined,
  full: LandedCiHistory,
): Outcome {
  if (read?.history === undefined) return answered(full);
  const observation = createHash("sha256")
    .update(JSON.stringify([source.id, source.repository, source.ref, full]))
    .digest("hex");
  if (read.history === historyEvidence.value) {
    if (read.observation !== observation)
      return {
        kind: "refused",
        status: 409,
        message: changedHistoryObservation,
      };
    if (read.entry === undefined) return answered({ ...full, observation });
    const entry = full.entries.find(
      (entry) => landedCiEntryKey(entry) === read.entry,
    );
    return entry === undefined
      ? {
          kind: "refused",
          status: 404,
          message: "This entry is not in the displayed CI history.",
        }
      : answered({ observation, entry });
  }
  const { entries, reference } = full;
  const glance: ProjectCiHistoryGlance = {
    observation,
    entries: entries.map(historyGlanceEntryOf),
    ...(reference === undefined
      ? {}
      : { reference: priorBuildFiguresOf(reference) }),
  };
  return answered(glance);
}
