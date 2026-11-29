import { GitCompare } from "lucide-react";
import { FrameTooltip, Icon } from "./Icon.tsx";
import { useOpenCurrentScopeReview } from "./pageStoryReviewOpening.tsx";
import type { OpenTerminal } from "./pageSessions.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { StartSession, type AdHocLaunches } from "./StartSession.tsx";
import "./dashboard-actions.css";

function ReviewChanges() {
  const openCurrentScope = useOpenCurrentScopeReview();
  return (
    <span className="tooltip-control tooltip-start dashboard-action">
      <button
        type="button"
        className="frame-button"
        aria-label="Review changes"
        onClick={() => {
          openCurrentScope?.();
        }}
      >
        <Icon icon={GitCompare} />
        <span className="dashboard-action-label">Review changes</span>
      </button>
      <FrameTooltip>Review changes</FrameTooltip>
    </span>
  );
}

export function DashboardActions({
  source,
  launches,
  presentTerminal,
  hidden,
}: {
  readonly source: PublishedSource;
  readonly launches: AdHocLaunches;
  readonly presentTerminal: OpenTerminal;
  readonly hidden: boolean;
}) {
  // Keep the launcher available for the pending terminal handoff across views.
  return (
    <nav
      className="dashboard-actions"
      aria-label="Dashboard actions"
      hidden={hidden}
    >
      <ReviewChanges />
      <StartSession
        sourceId={source.id}
        project={source.label}
        launches={launches}
        presentTerminal={presentTerminal}
        inDashboardActions
      />
    </nav>
  );
}
