import { BoardRegion } from "./Board.tsx";
import type { BoardProjection } from "./boardProjection.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { DashboardRoute } from "./dashboardRouteUrl.ts";
import { Suspense } from "react";
import { IntentReadRecovery } from "./intentReadRecovery.tsx";
import type { Visibility } from "./pageVisibility.ts";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { IntentOnPage, RetainedFollowUpPerspective } from "./OnDemandViews.tsx";

// The project's Board, kept mounted while hidden, and the Intent body that
// replaces it when the route shows the Intent perspective.
export function BoardOrIntent({
  source,
  work,
  launches,
  showsBoard,
  showsIntent,
  followUp,
  visibility,
  limitStands,
  openRoster,
  projection,
}: {
  readonly source: PublishedSource;
  readonly work: PublishedWork | undefined;
  readonly launches: MachineSessions;
  readonly showsBoard: boolean;
  readonly showsIntent: boolean;
  readonly followUp: DashboardRoute["followUp"];
  readonly visibility: Visibility;
  readonly limitStands: boolean;
  readonly openRoster: (agent: string, element: HTMLElement) => void;
  // The composition's shared projection. Absent until published work arrives,
  // while the project launcher stays mounted above this body.
  readonly projection: BoardProjection | undefined;
}) {
  return (
    <>
      {work && projection && (
        <main hidden={!showsBoard}>
          <BoardRegion
            active={showsBoard}
            sourceId={source.id}
            project={source.label}
            work={work}
            launches={launches}
            onOpenRoster={openRoster}
            projection={projection}
          />
        </main>
      )}
      {showsIntent && (
        <IntentReadRecovery visibility={visibility} limitStands={limitStands}>
          <Suspense fallback={<p role="status">Loading Intent…</p>}>
            {followUp !== undefined ? (
              <RetainedFollowUpPerspective
                source={source}
                work={work}
                records={launches.records}
                workspaces={launches.workspaces}
                destination={followUp}
              />
            ) : (
              <IntentOnPage
                source={source}
                work={work}
                records={launches.records}
                workspaces={launches.workspaces}
              />
            )}
          </Suspense>
        </IntentReadRecovery>
      )}
    </>
  );
}
