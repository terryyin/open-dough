// The kept answer of an automatic start (`./automaticStart.ts`) as a
// developer reads it: a started execution its start script then refused (an
// unready story or a waiting dependency) is held with the script's
// explanation. The script stays the only eligibility judge.
import type { AutomaticStart } from "../src/automaticStart.ts";
import type { LaunchAttemptRecord } from "../src/launchOutcome.ts";

export function keptAutomaticStart(
  reporting: LaunchAttemptRecord,
  attempts: readonly LaunchAttemptRecord[],
): AutomaticStart | undefined {
  const start = reporting.automaticStart;
  if (start?.outcome?.state !== "started") return start;
  const startedId = start.outcome.attempt;
  const refused = attempts.find((entry) => entry.id === startedId)?.outcome;
  return refused?.kind === "failed" && refused.reason === "start-refused"
    ? {
        ...start,
        outcome: {
          state: "held",
          reason: "start refused",
          detail: refused.explanation,
        },
      }
    : start;
}
