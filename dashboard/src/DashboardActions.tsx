import { GitCompare } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { DashboardPerspective } from "./dashboardRouteUrl.ts";
import { FrameTooltip, Icon } from "./Icon.tsx";
import { keepHeight } from "./measuredHeight.ts";
import { useOpenCurrentScopeReview } from "./pageStoryReviewOpening.tsx";
import type { OpenTerminal } from "./pageSessions.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { RecentStories } from "./recentStoriesControl.tsx";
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
  perspective,
  onSelectProject,
  selectedStoryActions,
  work,
  launches,
  presentTerminal,
}: {
  readonly source: PublishedSource;
  readonly perspective: DashboardPerspective;
  readonly onSelectProject: (next: PublishedSource) => void;
  // The selected story's actions, which come before the project's Start
  // session (`./SelectedStoryActions.tsx`).
  readonly selectedStoryActions?: ReactNode;
  readonly work: PublishedWork | undefined;
  readonly launches: AdHocLaunches;
  readonly presentTerminal: OpenTerminal;
}) {
  const actions = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const row = actions.current;
    if (row === null) return;
    return keepHeight(row, row, "--dashboard-actions-height").stop;
  }, []);

  // Review changes opens a published scope, so it waits until published work
  // is shown. Start session needs no published read, and stays for a pending
  // terminal handoff across views.
  return (
    <nav
      ref={actions}
      className="dashboard-actions"
      aria-label="Dashboard actions"
    >
      <div className="dashboard-leading-actions">
        <RecentStories
          perspective={perspective}
          project={source.id}
          onSelectProject={onSelectProject}
        />
        {work !== undefined && <ReviewChanges />}
      </div>
      {selectedStoryActions}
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
