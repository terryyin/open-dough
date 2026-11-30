// One work item's card in its column (`./Columns.tsx`), read at two levels.
// Its scan view leads with the title, then a quiet meta line of Backlog
// priority, the assigned or preparing developer, and compact slice progress
// on Taken work (with a brief source qualification). Preparation badges and
// the story's start eligibility (`./startEligibility.ts`), dependencies, then
// launches (`./StoryCardLaunches.tsx`) and Done history follow; the current
// session and its primary action carry the strongest emphasis. The inspection
// group stays secondary: Inspect story opens and closes detail
// (`./StoryDetail.tsx`, `./pageStoryInspection.tsx`), and Review changes
// (`./StoryReviewAction.tsx`) is shown when offered. Clicking an empty area of
// the card toggles the page's selected story (`./pageStorySelection.tsx`).
// While its story starts on this machine (`./storyStartup.ts`), the card's
// action buttons are disabled. Selection, facts and source links stay
// available. The startup status describes the card and each unavailable action
// (`./protectedFrame.ts`). The card holds the keyboard once a
// launch dialog hands the startup off (`./launchDialogLauncher.ts`).

import { useId, useRef, type ComponentProps, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Icon } from "./Icon.tsx";
import "./frame-controls.css";
import type { PublishedWork, WorkEntry } from "./publishedWork.ts";
import { StoryCardDependencies } from "./StoryCardDependencies.tsx";
import { StoryCardPreparationFacts } from "./StoryCardPreparation.tsx";
import { SliceProgress } from "./SliceProgress.tsx";
import { WorkSourceLinks } from "./WorkSourceLinks.tsx";
import { StoryDetail } from "./StoryDetail.tsx";
import {
  PreparingFacts,
  TakenOwnerFacts,
  type OpenRoster,
} from "./AgentAssignmentFacts.tsx";
import { storyCardMarks } from "./storyCardFocus.ts";
import type { ReadSessions } from "./readSessions.ts";
import { StoryCardLaunches } from "./StoryCardLaunches.tsx";
import { StoryCardDoneSessions } from "./StoryCardDoneSessions.tsx";
import { SessionFollowUp, TakenStoryFollowUp } from "./FollowUp.tsx";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";
import { StoryNotes } from "./StoryNotesControl.tsx";
import { StoryReviewAction } from "./StoryReviewAction.tsx";
import {
  storyCardSessionsOf,
  storySessionsOf,
  type LaunchWithState,
} from "./agentLaunch.ts";
import { storyCardAssignmentsOf } from "./agentAssignments.ts";
import { toggleOnEmptyArea } from "./pageStorySelection.tsx";
import { ProtectedFrameReason } from "./protectedFrame.ts";

export function StoryCard({
  work,
  entry,
  priority,
  showsSliceProgress,
  launches,
  doneSessions,
  offersStart,
  selected,
  onSelect,
  inspected,
  onInspect,
  onOpenRoster,
}: {
  // The published project snapshot containing this entry.
  work: PublishedWork;
  entry: WorkEntry;
  priority: number | undefined;
  // Taken cards only: queued work shows no progress.
  showsSliceProgress: boolean;
  launches: ComponentProps<typeof StoryCardLaunches>["launches"] &
    ComponentProps<typeof SessionFollowUp>["launches"] &
    Pick<ReadSessions, "records" | "workspaces">;
  // This story's own Done sessions, oldest first (`./columnSessions.ts`).
  doneSessions: readonly LaunchWithState[];
  // Backlog cards only: Taken work offers no launch.
  offersStart: boolean;
  // Whether this card is the page's selected story, which highlights it.
  selected: boolean;
  onSelect: (identity: string) => void;
  // Whether this card's detail is open.
  inspected: boolean;
  onInspect: (identity: string) => void;
  onOpenRoster: OpenRoster;
}) {
  const sourceId = work.source.id;
  const taken = work.taken.some(({ identity }) => identity === entry.identity);
  const cardRef = useRef<HTMLElement>(null);
  const detailId = `story-detail-${entry.identity.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  // Every startup of the story protects its frame.
  const starting =
    launches.storyStartupOf(sourceId, entry.identity) !== undefined;
  const statusId = useId();
  const eligibility = startEligibilityOf(entry);
  const reason = starting ? statusId : undefined;
  return (
    <article
      ref={cardRef}
      className={[
        "story-card",
        selected && "story-card-selected",
        starting && "story-card-starting",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={entry.title}
      aria-describedby={reason}
      onClick={toggleOnEmptyArea(() => {
        onSelect(entry.identity);
      })}
      {...storyCardMarks(entry.identity)}
    >
      <StartupFrame reason={reason}>
        <h3>{entry.title}</h3>
        <div className="story-card-meta">
          {priority !== undefined && (
            <p className="story-card-priority">Priority {priority}</p>
          )}
          <TakenOwnerFacts owner={entry.owner} onOpenRoster={onOpenRoster} />
          <PreparingFacts
            preparing={entry.preparing}
            onOpenRoster={onOpenRoster}
          />
          {showsSliceProgress && (
            <SliceProgress
              planSlices={entry.planSlices}
              progressSource={entry.progressSource}
              sliceClock={entry.sliceClock}
            />
          )}
        </div>
        <StoryCardPreparationFacts
          preparation={entry.preparation}
          eligibility={eligibility}
          executionOpen={storyCardSessionsOf(
            launches.launched,
            sourceId,
            entry.identity,
          ).some((record) => record.request.workflow === "execution")}
        />
        <StoryCardDependencies work={work} dependencies={entry.dependencies} />
        <StoryCardLaunches
          sourceId={sourceId}
          entry={entry}
          launches={launches}
          offersStart={offersStart}
          terminalInRow={taken}
          dependencyProblem={dependencyStartReason(eligibility)}
          statusId={statusId}
        />
        <StoryCardDoneSessions
          sessions={doneSessions}
          storyCardAssignments={storyCardAssignmentsOf(entry)}
          followUpOf={(record) => (
            <SessionFollowUp
              record={record}
              project={work.source.label}
              sourceId={sourceId}
              launches={launches}
            />
          )}
        />
        {taken && (
          <TakenStoryFollowUp
            story={entry}
            revision={work.revision}
            project={work.source.label}
            sourceId={sourceId}
            launches={launches}
            sessions={storySessionsOf(
              launches.records,
              sourceId,
              entry.identity,
            )}
          />
        )}
      </StartupFrame>
      <div
        className="story-card-action-group story-card-inspection-group"
        role="group"
        aria-label="Inspection actions"
      >
        <StartupFrame reason={reason}>
          <button
            type="button"
            className="inspect-story frame-disclosure-button"
            aria-expanded={inspected}
            aria-controls={detailId}
            aria-describedby={reason}
            onClick={() => {
              onInspect(entry.identity);
              // Closing detail returns focus to this story's card.
              if (inspected) {
                queueMicrotask(() => {
                  cardRef.current?.focus();
                });
              }
            }}
          >
            <Icon icon={ChevronRight} />
            {inspected ? "Hide detail" : "Inspect story"}
          </button>
          <StoryNotes
            sourceId={sourceId}
            identity={entry.identity}
            title={entry.title}
          />
          <StoryReviewAction
            taken={taken}
            records={launches.records}
            sourceId={sourceId}
            work={entry}
          />
        </StartupFrame>
      </div>
      <StartupFrame reason={reason}>
        {inspected && <StoryDetail entry={entry} detailId={detailId} />}
        {!inspected && starting && (
          <ul className="story-card-links" aria-label="Source links">
            <WorkSourceLinks entry={entry} />
          </ul>
        )}
      </StartupFrame>
    </article>
  );
}

// A part of the card that its story's startup protects: disabled, with each
// action described by the startup status `reason`, while one is given.
function StartupFrame({
  reason,
  children,
}: {
  readonly reason: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <fieldset className="story-card-frame" disabled={reason !== undefined}>
      <ProtectedFrameReason value={reason}>{children}</ProtectedFrameReason>
    </fieldset>
  );
}
