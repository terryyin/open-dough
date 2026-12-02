// Card-facing preparation and readiness: the scan view's badges and the
// problems that leave them unknown. On every Story card the green badge is the derived start eligibility (`./startEligibility.ts`),
// and unsatisfied dependencies take its place. What each badge
// summarizes is explained in the story's inspected detail
// (`./StoryDetail.tsx`), from the same already-loaded facts.

import { preparationBadge, type WorkPreparation } from "./storyPreparation.ts";
import {
  dependencyBlockedLabel,
  type StartEligibility,
} from "./startEligibility.ts";

export function StoryCardPreparationFacts({
  preparation,
  eligibility,
  executionOpen = false,
}: {
  preparation: WorkPreparation | undefined;
  eligibility: StartEligibility;
  executionOpen?: boolean;
}) {
  if (preparation === undefined) {
    return null;
  }
  if (preparation.status === "loading") {
    return <p className="story-card-preparation quiet">Reading preparation…</p>;
  }
  if (preparation.status === "not-recorded") {
    return (
      <div className="story-card-preparation">
        <p className="badge-row">
          <span className="badge badge-not-recorded">Not recorded</span>
        </p>
      </div>
    );
  }
  if (preparation.status === "unsupported-version") {
    return (
      <div className="story-card-preparation">
        <p className="preparation-problem">
          Unsupported story-state schema version{" "}
          {String(preparation.schemaVersion)}.
        </p>
      </div>
    );
  }
  if (preparation.status === "unavailable") {
    return (
      <div className="story-card-preparation">
        <p className="preparation-problem">{preparation.problem}</p>
      </div>
    );
  }

  const prep = preparationBadge(preparation);
  const ready = eligibility.status === "eligible";
  const blockedBy = dependencyBlockedLabel(eligibility);
  const assessment = preparation.assessment;

  return (
    <div className="story-card-preparation">
      <p className="badge-row" aria-label="Preparation and readiness">
        {prep && (
          <span className={`badge badge-${prep.kind}`}>{prep.label}</span>
        )}
        {preparation.approach.kind === "planless" && (
          <span className="badge badge-planless">Planless</span>
        )}
        {ready && !executionOpen && (
          <span className="badge badge-ready">Ready for execution</span>
        )}
        {blockedBy && (
          <span className="badge badge-blocked-by-dependencies">
            {blockedBy}
          </span>
        )}
        {assessment.status === "not-ready" && (
          <span className="badge badge-not-ready">Not ready</span>
        )}
        {(assessment.status === "ready" || assessment.status === "not-ready") &&
          assessment.changedSinceReview && (
            <span className="badge badge-changed-since-review">
              Changed since readiness review
            </span>
          )}
        {assessment.status === "plan-association-conflict" && (
          <span className="badge badge-plan-association-conflict">
            Plan association conflict
          </span>
        )}
        {assessment.status === "unavailable" && (
          <span className="badge badge-not-ready">Readiness unavailable</span>
        )}
      </p>
    </div>
  );
}
