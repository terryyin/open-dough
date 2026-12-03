// A retained landing observation that stands on a skip without the CI
// provider's skipped run as evidence: an equivalent build, or a gap naming an
// equivalent build or a skip, kept before history recorded that run. Such an
// observation may rest on a skip an earlier release inferred from workflow
// paths, so collection observes the landing again
// (`./landedCiCollectionLanding.ts`); browsing history leaves it as kept. A
// newly kept skip names its run
// (`keptResolution`, `./landedCiObservation.ts`) and stays final.
import type { Observation } from "./landedCiObservation.ts";

export function skipWithoutProviderEvidence(held: Observation): boolean {
  if (held.kind === "pending" || held.skippedRun !== undefined) return false;
  if (held.kind === "build") return held.selection === "equivalent";
  return (
    held.build?.provenance === "equivalent" ||
    held.requestedStatus?.kind === "skipped"
  );
}
