// The selected story's comparison summary and bar. The summary, on the
// status row, holds the active comparison's recorded agent, with that agent's
// portrait when the rotation knows it, or its reading, unavailable or failed
// state with Retry, beside the eye that reveals the comparison details. The
// bar under the title holds what `leading` holds (the files toggle and the
// comparison choice), then the details. The details use the review details'
// disclosure (`./StoryReviewDetailsSection.tsx`): they start collapsed for
// each story, stay open across a new read, and hold Refresh, which re-reads
// the comparison while keeping the choice.

import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { RecordedAgent } from "./AgentPortrait.tsx";
import { IconButton } from "./Icon.tsx";
import {
  ReviewDetails,
  ReviewDetailsEye,
  type ReviewDetailsPlace,
} from "./StoryReviewDetailsSection.tsx";
import type { StoryCompare } from "./IntentStoryCompare.tsx";
import {
  CompactComparisonState,
  ComparisonDetail,
  type LensComparison,
} from "./IntentStoryComparison.tsx";
import type { StorySummary } from "./IntentStorySummary.tsx";
import { InseparableSessions } from "./IntentInseparableSessions.tsx";
import "./intent-comparison-bar.css";

// The agent a published comparison records, its portrait beside its name;
// a landed run records none.
function ComparisonAgent({
  comparison,
}: {
  readonly comparison: Extract<LensComparison, { state: "compared" }>;
}) {
  const { review } = comparison;
  if (review?.kind !== "published" && review?.kind !== "published-taken")
    return null;
  return (
    <RecordedAgent
      agent={review.agent}
      className="intent-comparison-summary-agent"
    />
  );
}

function RefreshComparison({ compare }: { readonly compare: StoryCompare }) {
  return (
    <IconButton
      label="Refresh"
      icon={RefreshCw}
      aria-disabled={compare.reading}
      onClick={() => {
        if (!compare.reading) compare.onRefresh();
      }}
    />
  );
}

export function ComparisonSummary({
  summary,
  details,
}: {
  readonly summary: StorySummary;
  readonly details: ReviewDetailsPlace;
}) {
  const { comparison } = summary;
  return (
    <div
      className="intent-comparison-summary"
      role="group"
      aria-label="Comparison summary"
    >
      {comparison.state === "compared" && comparison.reading !== true && (
        <ComparisonAgent comparison={comparison} />
      )}
      <CompactComparisonState
        comparison={comparison}
        onRetry={summary.onRetry}
      />
      <ReviewDetailsEye details={details} />
    </div>
  );
}

export function IntentComparisonBar({
  summary,
  compare,
  leading,
  details,
}: {
  readonly summary: StorySummary;
  readonly compare: StoryCompare | undefined;
  readonly leading: ReactNode;
  readonly details: ReviewDetailsPlace;
}) {
  return (
    <>
      <div className="intent-comparison-row">{leading}</div>
      <ReviewDetails details={details}>
        <div className="intent-story-detail">
          <ComparisonDetail
            comparison={summary.comparison}
            completed={summary.story.completed}
          />
          <InseparableSessions comparison={summary.comparison} />
          {compare !== undefined && <RefreshComparison compare={compare} />}
        </div>
      </ReviewDetails>
    </>
  );
}
