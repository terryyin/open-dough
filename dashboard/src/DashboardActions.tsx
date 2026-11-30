import type { ReactNode } from "react";
import type { OpenTerminal } from "./pageSessions.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { StartSession, type AdHocLaunches } from "./StartSession.tsx";
import "./dashboard-actions.css";

export function DashboardActions({
  source,
  launches,
  presentTerminal,
  hidden,
  selectedStory,
}: {
  readonly source: PublishedSource;
  readonly launches: AdHocLaunches;
  readonly presentTerminal: OpenTerminal;
  readonly hidden: boolean;
  // The selected story's actions, which come before Start session.
  readonly selectedStory?: ReactNode;
}) {
  // Keep the launcher available for the pending terminal handoff across views.
  return (
    <nav
      className="dashboard-actions"
      aria-label="Dashboard actions"
      hidden={hidden}
    >
      {selectedStory}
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
