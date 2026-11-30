import type { ReactNode } from "react";
import { useBackToBoard } from "./BackToBoard.tsx";
import { DashboardActions } from "./DashboardActions.tsx";
import type { MachineSessions } from "./agentLaunches.ts";
import { BoardOrIntent } from "./boardOrIntent.tsx";
import type { DashboardRoute } from "./dashboardRouteUrl.ts";
import type { useObservationAttempt } from "./observationAttempt.ts";
import type { Visibility } from "./pageVisibility.ts";
import { AgentRoster } from "./AgentRoster.tsx";
import { ProjectActions } from "./ProjectActions.tsx";
import { PublishedReadStatus } from "./PublishedReadStatus.tsx";
import { usePageSessions } from "./pageSessions.ts";
import { PerspectiveScroll } from "./perspectiveScroll.tsx";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { SelectedStoryActions } from "./SelectedStoryActions.tsx";
import { StartupAnnouncer } from "./StartupAnnouncer.tsx";
import { StartupRecovery } from "./StartupRecovery.tsx";
import { StoryDestination, useStoryDestination } from "./StoryDestination.tsx";

// Dashboard actions and the scrollable Board, Intent, or roster body.
// The banner and this content share the story-reference navigation context.
export function ConfiguredDashboardContent({
  source,
  work,
  route,
  destination,
  showsIntent,
  showsRoster,
  showsBoard,
  storyNotice,
  attempt,
  reading,
  refresh,
  withheld,
  recoversAt,
  limitedUntil,
  notice,
  launches,
  visibility,
  readFailure,
  openRoster,
  rosterAgent,
  onBack,
  showStories,
  selectProject,
}: {
  readonly source: PublishedSource;
  readonly work: PublishedWork | undefined;
  readonly route: DashboardRoute;
  readonly destination: ReturnType<typeof useStoryDestination>;
  readonly showsIntent: boolean;
  readonly showsRoster: boolean;
  readonly showsBoard: boolean;
  readonly storyNotice: ReactNode;
  readonly attempt: ReturnType<typeof useObservationAttempt>["attempt"];
  readonly reading: boolean;
  readonly refresh: () => void;
  readonly withheld: boolean;
  readonly recoversAt: Date | undefined;
  readonly limitedUntil: Date | undefined;
  readonly notice: string;
  readonly launches: MachineSessions;
  readonly visibility: Visibility;
  readonly readFailure: string | undefined;
  readonly openRoster: (agent: string, element: HTMLElement) => void;
  readonly rosterAgent: string | undefined;
  readonly onBack: () => void;
  readonly showStories: (project: PublishedSource) => void;
  readonly selectProject: (project: PublishedSource) => void;
}) {
  const { presentTerminal } = usePageSessions();
  const backToBoard = useBackToBoard(showsBoard, () => {
    showStories(source);
  });
  return (
    <>
      <DashboardActions
        source={source}
        perspective={route.perspective}
        onSelectProject={selectProject}
        selectedStoryActions={
          <SelectedStoryActions
            sourceId={source.id}
            work={work}
            launches={launches}
          />
        }
        work={work}
        launches={launches}
        presentTerminal={presentTerminal}
        reviewChangesTakesFocus={backToBoard.reviewChangesTakesFocus}
        onReviewChangesFocused={backToBoard.reviewChangesFocused}
      />
      <PerspectiveScroll
        perspective={showsIntent ? "intent" : showsRoster ? "roster" : "board"}
      >
        <div className="page-header">
          <StoryDestination
            route={route}
            status={destination}
            retry={() => {
              window.location.reload();
            }}
            showStories={() => {
              showStories(source);
            }}
          />
          <PublishedReadStatus
            attempt={attempt}
            reading={reading}
            work={work}
            withheld={withheld}
            recoversAt={recoversAt}
            limitedUntil={limitedUntil}
            notice={notice}
          />
          {storyNotice}
          <ProjectActions
            source={source}
            work={work}
            feedbackMaintenance={launches.feedbackMaintenance}
            hidden={!showsBoard}
            checking={reading}
            refresh={refresh}
          />
          {showsBoard && (
            <StartupRecovery
              items={launches.recoveriesOf(source.id)}
              evidence={launches.attemptEvidence}
              actions={launches}
            />
          )}
          <StartupAnnouncer
            sourceId={source.id}
            startups={launches.storyStartupsOf(source.id)}
          />
        </div>
        <BoardOrIntent
          source={source}
          work={work}
          launches={launches}
          showsBoard={showsBoard}
          showsIntent={showsIntent}
          followUp={route.followUp}
          visibility={visibility}
          limitStands={limitedUntil !== undefined}
          openRoster={openRoster}
          returnToBoard={backToBoard.returnToBoard}
        />
        {showsRoster && (
          <main>
            <AgentRoster
              source={source}
              work={work}
              problem={readFailure}
              agent={rosterAgent}
              onBack={onBack}
            />
          </main>
        )}
      </PerspectiveScroll>
    </>
  );
}
