// Intent's story CI comparison read for the local authenticated read
// boundary (`./authenticatedRead.ts`): `intent=ci-comparison` with one story
// `identity`. Resolves baseline, branch and landed endpoints from published
// history (done) or the published claim and live profile (Taken), both at
// the trunk the mounted refresh verifies. Malformed
// identities are refused here before any `gh` or Git call. A done story's
// final answer is remembered for this process
// (`./intentCiComparisonAnswers.ts`); Taken answers, unavailable answers and
// answers with unavailable slots are read afresh. Internal Landed pending
// judgment survives public projection and keeps Done answers refreshable.

import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import type { StoryCiComparisonAnswer } from "../src/storyCiComparison.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  selectedCiComparisonKey,
  type SelectedCiComparisonAnswer,
} from "../src/selectedCiComparison.ts";
import {
  ciComparisonAnswerKey,
  keptCiComparisonAnswer,
  rememberCiComparisonAnswer,
  selectedCiComparisonAnswers,
  type CiComparisonAnswers,
} from "./intentCiComparisonAnswers.ts";
import {
  parseIntentCiComparisonRead,
  type IntentCiComparisonRead,
} from "./intentCiComparisonParse.ts";
import {
  performDoneComparison,
  performTakenComparison,
} from "./intentCiComparisonResolve.ts";
import { performSelectedComparison } from "./intentCiSelectedComparisonResolve.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import { rememberedByKey } from "./rememberedByKey.ts";
import {
  storyCiComparisonSource,
  type ComparisonRefresh,
  type StoryCiComparisonSource,
} from "./storyCiComparisonSource.ts";
import { withCiGitHubWait } from "./ciGitHubWait.ts";

export type { IntentCiComparisonRead, StoryCiComparisonAnswer };
export { parseIntentCiComparisonRead };

export function readingIntentCiComparisonOf(
  source: PublishedSource,
  read: IntentCiComparisonRead,
): string {
  return `the CI comparison of ${read.identity} of ${source.repository}`;
}

export async function performIntentCiComparisonRead(
  source: PublishedSource,
  read: IntentCiComparisonRead,
  signal: AbortSignal,
  acquisition: StoryCiComparisonSource | ComparisonRefresh,
): Promise<Outcome> {
  return defaultReader(source, read, signal, acquisition);
}

const defaultReader = ciComparisonReader(
  { get: keptCiComparisonAnswer, set: rememberCiComparisonAnswer },
  selectedCiComparisonAnswers,
);

// The authenticated reader and isolated owners execute this same read path.
export function ciComparisonReader(
  answers: Pick<CiComparisonAnswers, "get" | "set">,
  selected = rememberedByKey<SelectedCiComparisonAnswer>(),
) {
  return async (
    source: PublishedSource,
    read: IntentCiComparisonRead,
    signal: AbortSignal,
    acquisition: StoryCiComparisonSource | ComparisonRefresh,
  ): Promise<Outcome> => {
    // Acquisition starts only when no kept answer serves the read.
    const evidence = () =>
      "trunks" in acquisition
        ? comparisonAcquisition(source, signal, acquisition)
        : acquisition;
    const { identity, range } = read;
    if (range !== undefined) {
      const key = selectedCiComparisonKey(source, identity, range);
      const kept = selected.get(key);
      if (kept !== undefined) return answered(kept);
      const answer = await withCiGitHubWait(() =>
        performSelectedComparison(
          evidence(),
          source.id,
          identity,
          range,
          new Date().toISOString(),
        ),
      );
      signal.throwIfAborted();
      if (
        answer.kind === "selection" &&
        answer.phase === "done" &&
        answer.baseline.kind === "build" &&
        answer.selection.kind === "build" &&
        answer.baseline.selection === "exact" &&
        answer.selection.selection === "exact" &&
        answer.baseline.laterRunning !== true &&
        answer.selection.laterRunning !== true
      )
        selected.set(key, answer);
      return answered(answer);
    }

    const key = ciComparisonAnswerKey(source.repository, read.identity);
    const kept = answers.get(key);
    if (kept !== undefined) return answered(kept);

    const checkedAt = new Date().toISOString();
    const reading = evidence();
    const { answer, landedPending } = await withCiGitHubWait(async () => {
      const endpoints = await reading.endpoints(identity);
      switch (endpoints.phase) {
        case "done":
          return performDoneComparison(
            reading,
            endpoints.endpoints,
            identity,
            checkedAt,
          );
        case "taken":
          return {
            answer: await performTakenComparison(
              reading,
              endpoints.endpoints,
              identity,
              checkedAt,
            ),
            landedPending: false,
          };
      }
    });
    signal.throwIfAborted();
    if (!landedPending) answers.set(key, answer);
    return answered(answer);
  };
}

function comparisonAcquisition(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ComparisonRefresh,
) {
  const bound = AbortSignal.timeout(readWaitLimitMs);
  return storyCiComparisonSource(
    source,
    AbortSignal.any([bound, signal]),
    refresh,
  );
}
