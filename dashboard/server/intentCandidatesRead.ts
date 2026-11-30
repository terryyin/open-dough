// Reads of a project's Test Optimization Candidates record at a pinned
// revision for the local authenticated read boundary
// (`./authenticatedRead.ts`): one fixed path
// (`.planning/TEST-OPTIMIZATION-CANDIDATES.md`), never a client-supplied
// path (`intent=test-optimization-candidates`). Distinct absent and
// unreadable outcomes; Markdown shape (matched or mismatched) is the
// browser parser's. Modelled on Intent locations (`./intentLocationsRead.ts`).

import { readingPathAt } from "../src/authenticatedReadRules.ts";
import { testOptimizationCandidatesPath } from "../src/testOptimizationCandidatesPath.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { textAtTree } from "./gitTreeFiles.ts";
import {
  publishedIntentRecordTree,
  unpublishedRevision,
} from "./publishedTree.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import type { ReportedFailure } from "./readFailureMessage.ts";
import { parsePinnedIntentRead } from "./intentReadParameters.ts";
import type { RefusedParameters } from "./refusedParameters.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";

// Test Optimization Candidates at a revision: null when absent;
// `candidatesProblem: "unreadable"` when the fixed path could not be read;
// otherwise the published Markdown text.
export type IntentCandidatesAnswer = {
  readonly revision: string;
  readonly candidates: string | null;
  readonly candidatesProblem?: "unreadable";
  readonly recovery?: ReportedFailure["recovery"];
};

export type IntentCandidatesRead = {
  readonly kind: "intent-candidates-at";
  readonly revision: string;
};

const candidatesRefusal =
  "A Test Optimization Candidates read names only a pinned revision.";

// The candidates read a request names, undefined when it names none.
export function parseIntentCandidatesRead(
  params: URLSearchParams,
): IntentCandidatesRead | RefusedParameters | undefined {
  return parsePinnedIntentRead(
    params,
    "test-optimization-candidates",
    "intent-candidates-at",
    candidatesRefusal,
  );
}

// What a candidates read names as being read before any file is.
export function readingIntentCandidatesOf({
  revision,
}: IntentCandidatesRead): string {
  return readingPathAt(testOptimizationCandidatesPath, revision);
}

// Reads the fixed candidates record from an admitted published tree.
export async function performIntentCandidatesRead(
  source: PublishedSource,
  { revision }: IntentCandidatesRead,
  signal: AbortSignal,
): Promise<Outcome> {
  const tree = await publishedIntentRecordTree(source, revision, signal);
  if (tree === undefined) return unpublishedRevision;
  const record = await textAtTree(
    reviewRepositoryPath(source),
    tree,
    testOptimizationCandidatesPath,
    signal,
  );
  signal.throwIfAborted();
  if (record.kind === "unavailable") {
    return answered({
      revision,
      candidates: null,
      candidatesProblem: "unreadable",
      recovery: "transient",
    });
  }
  return answered({
    revision,
    candidates: record.kind === "text" ? record.text : null,
  });
}
