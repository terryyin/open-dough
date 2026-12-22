import { publishBacklogOrder } from "./backlogOrderClient.ts";
import { BacklogEditor } from "./BacklogEditor.tsx";
import type { ReactNode } from "react";
import { useBackToBoard } from "./BackToBoard.tsx";
import { DashboardActions } from "./DashboardActions.tsx";
import type { MachineSessions } from "./agentLaunches.ts";
import { useBoardProjection, type BoardProjection } from "./boardProjection.ts";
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

const absentRetrievedAt = new Date(0);

// Same hook calls before published work arrives. No catalog, so the shared
// view does not read bodies or move the page range.
function absentWork(source: PublishedSource): PublishedWork {
  return {
    source,
    revision: "",
    backlogText: "",
    retrievedAt: absentRetrievedAt,
    direction: "",
    taken: [],
    backlog: [],
  };
}

type ContentProps = {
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
};

// Dashboard actions and the scrollable Board, Intent, or roster body.
// The banner and this content share the story-reference navigation context.
// This one component stays mounted across missing published work and across
// Board and Intent. Once work has arrived, it owns the one projection the
// Board renders. Dashboard actions stay available in Intent and the roster.
export function ConfiguredDashboardContent(props: ContentProps) {
  const arrived = props.work !== undefined;
  const projection = useBoardProjection({
    sourceId: props.source.id,
    work: props.work ?? absentWork(props.source),
    launches: props.launches,
    ready: arrived,
  });
  return (
    <BacklogEditor
      work={props.work}
      launches={props.launches}
      publish={publishBacklogOrder}
    >
      <ConfiguredDashboardBody
        {...props}
        projection={arrived ? projection : undefined}
      />
    </BacklogEditor>
  );
}

function ConfiguredDashboardBody({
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
  projection,
}: ContentProps & { readonly projection: BoardProjection | undefined }) {
  const { presentTerminal } = usePageSessions();
  const backToBoard = useBackToBoard(
    showsBoard,
    work === undefined && !reading,
    () => {
      showStories(source);
    },
  );
  return (
    <>
      <DashboardActions
        source={source}
        perspective={route.perspective}
        onSelectProject={selectProject}
        selectedStoryActions={(reviewChanges) => (
          <SelectedStoryActions
            sourceId={source.id}
            work={work}
            launches={launches}
            selectedDone={projection?.recent.selected}
            doneRevision={projection?.recent.revision}
            reviewChanges={reviewChanges}
          />
        )}
        work={work}
        launches={launches}
        presentTerminal={presentTerminal}
        returnToBoard={backToBoard.returnToBoard}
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
          projection={projection}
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
