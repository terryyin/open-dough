// The kept answer of an automatic start (`./automaticStart.ts`) as a
// developer reads it: a started execution its start script then refused (an
// unready story or a waiting dependency) is held with the script's
// explanation, from the time that refusal settled. The script stays the only
// eligibility judge.
import type { AutomaticStart } from "../src/automaticStart.ts";
import type { LaunchAttemptRecord } from "../src/launchOutcome.ts";

// The kept answer and when its current outcome was reached.
export type KeptAutomaticStart = AutomaticStart & {
  readonly decidedAt: string;
};

export function keptAutomaticStart(
  reporting: LaunchAttemptRecord,
  attempts: readonly LaunchAttemptRecord[],
): KeptAutomaticStart | undefined {
  const start = reporting.automaticStart;
  if (start === undefined) return undefined;
  const evaluated = { ...start, decidedAt: start.evaluatedAt };
  if (start.outcome?.state !== "started") return evaluated;
  const startedId = start.outcome.attempt;
  const child = attempts.find((entry) => entry.id === startedId);
  const refused = child?.outcome;
  return refused?.kind === "failed" && refused.reason === "start-refused"
    ? {
        ...start,
        decidedAt: child?.settledAt ?? start.evaluatedAt,
        outcome: {
          state: "held",
          reason: "start refused",
          detail: refused.explanation,
        },
      }
    : evaluated;
}
