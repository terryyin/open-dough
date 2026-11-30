import type { ReactNode } from "react";
import type { OpenTerminal } from "./pageSessions.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { StartSession, type AdHocLaunches } from "./StartSession.tsx";
import "./dashboard-actions.css";

export function DashboardActions({
  source,
  selectedStoryActions,
  launches,
  presentTerminal,
  hidden,
}: {
  readonly source: PublishedSource;
  // The selected story's actions, which come before the project's Start
  // session (`./SelectedStoryActions.tsx`).
  readonly selectedStoryActions?: ReactNode;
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
