import { GitCompare } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { DashboardPerspective } from "./dashboardRouteUrl.ts";
import { BackToBoard } from "./BackToBoard.tsx";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { keepHeight } from "./measuredHeight.ts";
import { useOpenCurrentScopeReview } from "./pageStoryReviewOpening.tsx";
import type { OpenTerminal } from "./pageSessions.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { RecentStories } from "./recentStoriesControl.tsx";
import { StartSession, type AdHocLaunches } from "./StartSession.tsx";
import "./dashboard-actions.css";

// Review changes takes the keyboard while `takesFocus`, also once it first
// shows, and reports that it has. Its tooltip lines up with the row's start
// while it leads the row's actions after Recent stories.
function ReviewChanges({
  leading,
  takesFocus,
  onFocused,
}: {
  readonly leading: boolean;
  readonly takesFocus: boolean;
  readonly onFocused: () => void;
}) {
  const openCurrentScope = useOpenCurrentScopeReview();
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!takesFocus) return;
    button.current?.focus();
    onFocused();
  }, [takesFocus, onFocused]);
  return (
    <DashboardActionButton
      ref={button}
      name="Review changes"
      icon={GitCompare}
      className="review-changes"
      leading={leading}
      onClick={() => {
        openCurrentScope?.();
      }}
    />
  );
}

// The row's Review changes, placed by whether it leads the row's actions
// after Recent stories.
export type ReviewChangesAt = (leading: boolean) => ReactNode;

export function DashboardActions({
  source,
  perspective,
  onSelectProject,
  selectedStoryActions = (reviewChanges) => reviewChanges(true),
  work,
  launches,
  presentTerminal,
  returnToBoard,
  reviewChangesTakesFocus = false,
  onReviewChangesFocused = () => {},
}: {
  readonly source: PublishedSource;
  readonly perspective: DashboardPerspective;
  readonly onSelectProject: (next: PublishedSource) => void;
  // The selected story's actions around the row's Review changes, which come
  // before the project's Start session (`./SelectedStoryActions.tsx`).
  readonly selectedStoryActions?: (reviewChanges: ReviewChangesAt) => ReactNode;
  readonly work: PublishedWork | undefined;
  readonly launches: AdHocLaunches;
  readonly presentTerminal: OpenTerminal;
  // Review's return to the Board, which leads the toolbar in place of Review
  // changes, and its request for the keyboard on Review changes once the
  // Board shows (./BackToBoard.tsx).
  readonly returnToBoard: () => void;
  readonly reviewChangesTakesFocus?: boolean;
  readonly onReviewChangesFocused?: () => void;
}) {
  const actions = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const row = actions.current;
    if (row === null) return;
    return keepHeight(row, row, "--dashboard-actions-height").stop;
  }, []);

  // Review shows Back to Board first and no Review changes. On the Board,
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
        {perspective === "intent" && <BackToBoard onReturn={returnToBoard} />}
        <RecentStories
          perspective={perspective}
          project={source.id}
          onSelectProject={onSelectProject}
        />
      </div>
      {selectedStoryActions(
        (leading) =>
          perspective !== "intent" &&
          work !== undefined && (
            <ReviewChanges
              leading={leading}
              takesFocus={reviewChangesTakesFocus}
              onFocused={onReviewChangesFocused}
            />
          ),
      )}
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
