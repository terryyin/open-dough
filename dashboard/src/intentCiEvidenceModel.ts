// Shared evidence meanings; the provider owns live and retained read lifecycles.
import type { CiFollowUpReading } from "./ciFollowUpReading.ts";
import type { SelectedComparisonEndpointProofs } from "./ciComparisonProofs.ts";
import type { ScopeHistoryEndpoint } from "./ciScopeHistory.ts";
import type { CiTarget } from "./intentCiTarget.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type {
  CiComparisonRange,
  SelectedCiComparisonAnswer,
} from "./selectedCiComparison.ts";
import { branchResultOf } from "./storyCiComparison.ts";
import type { ComparisonReading } from "./useIntentCiComparison.ts";
import type { ComparisonEndpointProofs } from "./useIntentCiComparisonEntries.ts";
import type { JudgedReading } from "./useIntentCiJudgment.ts";
import type { HistoryReading } from "./useIntentCiHistory.ts";
import type { ShownProof } from "./useIntentCiShownProof.ts";

// One chosen session's recorded range, as Proof of sessions chosen together
// offers it.
export type ChosenSessionRange = {
  // The session as its review scope names it.
  readonly session: string;
  // The range's place among the session's recorded ranges, from 1.
  readonly position: number;
  readonly of: number;
  readonly range: CiComparisonRange;
};

// The chosen comparison's CI measurement, or why the choice has no range to
// measure. Sessions chosen together offer each chosen range, by its index in
// `ranges`, and measure the one chosen.
export type SelectedComparisonEvidence = (
  | {
      readonly kind: "measured";
      readonly comparison: ComparisonReading<SelectedCiComparisonAnswer>;
      readonly endpointProofs: SelectedComparisonEndpointProofs | undefined;
    }
  | { readonly kind: "unmeasured"; readonly explanation: string }
) & {
  readonly combined?: {
    readonly ranges: readonly ChosenSessionRange[];
    readonly chosen: number | undefined;
    readonly onChoose: (index: number) => void;
  };
};

export type CiEvidence =
  | { readonly kind: "inactive" }
  | {
      readonly kind: "retained";
      readonly source: PublishedSource;
      readonly identity: string;
      readonly doneEndpoint?: ScopeHistoryEndpoint;
      readonly doneEndpointReason?: string;
      readonly reading: CiFollowUpReading | undefined;
      readonly problem: string | undefined;
      readonly retry: () => void;
    }
  | Extract<CiTarget, { kind: "gap" }>
  | {
      readonly kind: "comparison";
      readonly phase: "done" | "taken";
      readonly source: PublishedSource;
      readonly story: string;
      readonly identity: string;
      readonly comparison: ComparisonReading;
      readonly endpointProofs: ComparisonEndpointProofs | undefined;
      readonly selectedComparison?: SelectedComparisonEvidence;
      readonly doneEndpoint?: ScopeHistoryEndpoint;
      readonly doneEndpointReason?: string;
    }
  | {
      readonly kind: "judged";
      readonly source: PublishedSource;
      readonly branch: string;
      readonly story: string | undefined;
      readonly judged: JudgedReading;
      readonly proof: ShownProof | undefined;
      // The trunk's: its collected CI time without runner waits history.
      readonly history?: HistoryReading;
      readonly projectEndpoint?: ScopeHistoryEndpoint;
      // Taken Story Branch: provisional comparison beside the live judgment.
      readonly comparison?: ComparisonReading;
      readonly comparisonStory?: string;
      readonly endpointProofs?: ComparisonEndpointProofs;
      readonly selectedComparison?: SelectedComparisonEvidence;
    };

export function selectedComparisonOf(
  evidence: CiEvidence,
): SelectedComparisonEvidence | undefined {
  return evidence.kind === "comparison" || evidence.kind === "judged"
    ? evidence.selectedComparison
    : undefined;
}

export function measuredStoryResult(evidence: CiEvidence): string | undefined {
  const comparison =
    evidence.kind === "comparison" || evidence.kind === "judged"
      ? evidence.comparison?.shown
      : undefined;
  if (comparison?.kind !== "comparison") return undefined;
  const result =
    comparison.phase === "done"
      ? comparison.landed
      : branchResultOf(comparison).slot;
  return result.kind === "build" ? result.revision : undefined;
}
