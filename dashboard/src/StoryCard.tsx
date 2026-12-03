// One work item's card in its column (`./Columns.tsx`), read at two levels.
// Its scan view leads with the title, then a quiet meta line of Backlog
// priority, the assigned or preparing developer, and compact slice progress
// on Taken work (with a brief source qualification). Preparation badges and
// the story's start eligibility (`./startEligibility.ts`), dependencies, then
// launches (`./StoryCardLaunches.tsx`) and Done history follow; the current
// session and its primary action carry the strongest emphasis. Its detail
// (`./StoryDetail.tsx`) opens from the selected card's own Detail toggle
// (`./StoryCardInspect.tsx`, `./pageStoryInspection.tsx`); its Starts, Notes
// and the rest of its actions are the Dashboard actions' once it is selected. Clicking
// an empty area of the card toggles the page's selected story
// (`./pageStorySelection.tsx`).
// While its story starts on this machine (`./storyStartup.ts`), the card's
// action buttons are disabled. Selection, facts and source links stay
// available. The startup status describes the card and each unavailable action
// (`./StartupFrame.tsx`). The card holds the keyboard once a
// launch dialog hands the startup off (`./launchDialogLauncher.ts`).

import type { ComponentProps } from "react";
import "./frame-controls.css";
import "./story-card-live-work.css";
import { storyCardLiveWorkClass } from "./storyCardLiveWork.ts";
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
import { StoryCardInspect } from "./StoryCardInspect.tsx";
import { SessionFollowUp } from "./FollowUp.tsx";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";
import { storyCardSessionsOf, type LaunchWithState } from "./agentLaunch.ts";
import { storyCardAssignmentsOf } from "./agentAssignments.ts";
import { toggleOnEmptyArea } from "./pageStorySelection.tsx";
import { StartupFrame } from "./StartupFrame.tsx";
import { storyReasonIds } from "./storyReasons.ts";

export function StoryCard({
  work,
  entry,
  priority,
  showsSliceProgress,
  launches,
  doneSessions,
  selected,
  onSelect,
  inspected,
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
  // Whether this card is the page's selected story, which highlights it.
  selected: boolean;
  onSelect: (identity: string) => void;
  // Whether this card's detail is open, by its Detail toggle or navigation.
  inspected: boolean;
  onOpenRoster: OpenRoster;
}) {
  const sourceId = work.source.id;
  const taken = work.taken.some(({ identity }) => identity === entry.identity);
  const { detail: detailId, status: statusId } = storyReasonIds(entry.identity);
  // Every startup of the story protects its frame.
  const starting =
    launches.storyStartupOf(sourceId, entry.identity) !== undefined;
  const reason = starting ? statusId : undefined;
  const eligibility = startEligibilityOf(entry);
  const ongoing = storyCardSessionsOf(
    launches.launched,
    sourceId,
    entry.identity,
  );
  return (
    <article
      className={[
        "story-card",
        selected && "story-card-selected",
        starting && "story-card-starting",
        storyCardLiveWorkClass(ongoing),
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
          executionOpen={ongoing.some(
            (record) => record.request.workflow === "execution",
          )}
        />
        <StoryCardDependencies work={work} dependencies={entry.dependencies} />
        <StoryCardLaunches
          sourceId={sourceId}
          entry={entry}
          launches={launches}
          // A Taken story's dependencies no longer gate a Start.
          dependencyProblem={
            taken ? undefined : dependencyStartReason(eligibility)
          }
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
        {selected && (
          <StoryCardInspect
            key={entry.identity}
            sourceId={sourceId}
            identity={entry.identity}
          />
        )}
      </StartupFrame>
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
