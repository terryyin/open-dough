// The Dashboard actions for the page's selected story (ADR 0008), in one
// group: the story's work actions (`./SelectedWorkActions.tsx`), a separator
// when any shows, the row's Review changes, then Notes for any story the
// published work names, including a Recently done one, a Taken story's
// whole-story Follow up, and a completed story's whole-story Follow up and
// review. Without a selection the published work names, the row keeps only
// Review changes. The row reads the selection and the published work, and
// selects nothing itself. A completed story's body is the one the page
// already read (`./doneStoriesRead.ts`).

import type { ComponentProps, ReactNode } from "react";
import { isOpen, storyCardSessionsOf, storySessionsOf } from "./agentLaunch.ts";
import { isCloudSession } from "./hostSession.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import type { ReviewChangesAt } from "./DashboardActions.tsx";
import { useDoneStoryRead } from "./doneStoriesRead.ts";
import { StoryFollowUp, TakenStoryFollowUp } from "./FollowUp.tsx";
import { useStorySelection } from "./pageStorySelection.tsx";
import { usePageSessions } from "./pageSessions.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { reviewableSessions, type Listed } from "./recentlyDoneListing.ts";
import { selectedEntryOf } from "./selectedEntry.ts";
import { offersWork, SelectedWorkActions } from "./SelectedWorkActions.tsx";
import { currentSessionOf, offersFollowUp } from "./sessionAccess.ts";
import { StartupFrame } from "./StartupFrame.tsx";
import { StoryNotes } from "./StoryNotesControl.tsx";
import { StoryReviewStateAction } from "./StoryReviewStateAction.tsx";
import { useStoryReviewStates } from "./storyReviewStates.ts";
import { storyReasonIds } from "./storyReasons.ts";

function SelectedStoryGroup({
  work,
  reviewChanges,
  children,
}: {
  readonly work?: ReactNode;
  readonly reviewChanges: ReviewChangesAt;
  readonly children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label="Selected story actions"
      className="selected-story-actions"
    >
      {work}
      {/* Divides the story's work actions from the actions after them. */}
      {work !== undefined && (
        <div
          role="separator"
          aria-orientation="vertical"
          className="selected-story-separator"
        />
      )}
      {reviewChanges(work === undefined)}
      {children}
    </div>
  );
}

export function SelectedStoryActions({
  sourceId,
  work,
  launches,
  selectedDone,
  doneRevision = "",
  reviewChanges,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launches: ComponentProps<typeof SelectedWorkActions>["launches"] &
    ComponentProps<typeof TakenStoryFollowUp>["launches"] &
    ComponentProps<typeof StoryFollowUp>["launches"] &
    Pick<
      MachineSessions,
      "launched" | "records" | "history" | "storyStartupOf"
    >;
  // The selected Recently done entry from the listed records, before paging.
  readonly selectedDone?: Listed | undefined;
  // The catalog revision that entry's body was read at.
  readonly doneRevision?: string | undefined;
  // The row's Review changes, which follows the story's work actions.
  readonly reviewChanges: ReviewChangesAt;
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
  const reviewStates = useStoryReviewStates(sourceId, true);
  const { hostOperations } = usePageSessions();
  const selected = selectedEntryOf(work, selectedIdentity);
  // A Recently done story's body is its done record's, once the page has
  // read it, as its card shows it; the row reads no record itself.
  const done = useDoneStoryRead(
    sourceId,
    selected?.stage === "done" ? selected.record : undefined,
  );
  // Its Follow up and review cover every one of its sessions, once read.
  const readDone = selectedDone?.awaitsSessions ? undefined : selectedDone;
  if (work === undefined || selected === undefined) return reviewChanges(true);
  if (selected.stage === "done") {
    const doneSessions =
      readDone === undefined
        ? []
        : // A hosted session counts whether or not it was marked done
          // here, and still reopens.
          readDone.sessions.filter(
            (record) => !isOpen(record) || isCloudSession(record.session),
          );
    return (
      <SelectedStoryGroup reviewChanges={reviewChanges}>
        <StoryNotes
          sourceId={sourceId}
          identity={selected.identity}
          title={done?.title ?? selected.identity}
        />
        {done !== undefined && readDone !== undefined && (
          // Keyed by its story, so an open composer and an in-flight request
          // stay with the story that started them.
          <StoryFollowUp
            key={`done ${done.identity}`}
            story={done}
            revision={doneRevision}
            sessions={doneSessions}
            project={work.source.label}
            sourceId={sourceId}
            launches={launches}
          />
        )}
        {readDone !== undefined && (
          <StoryReviewStateAction
            key={readDone.record.identity}
            identity={readDone.record.identity}
            sessions={reviewableSessions(readDone)}
            states={reviewStates}
          />
        )}
      </SelectedStoryGroup>
    );
  }
  const { entry } = selected;
  const taken = selected.stage === "taken";
  const sessions = storyCardSessionsOf(
    launches.launched,
    sourceId,
    entry.identity,
  );
  // An ongoing session replaces the story's Starts with its current session.
  const ongoing = sessions.length > 0;
  const workActions = {
    backlog: selected.stage === "backlog" && !ongoing,
    kept:
      taken && !ongoing
        ? launches.keptStartOf(sourceId, entry.identity, "execution")
        : undefined,
    current: currentSessionOf(sessions, hostOperations),
  };
  // Whole-story Follow up reads every session the story retains. The story's
  // card states the need for them.
  const followsUp =
    taken &&
    launches.history.ofStory(sourceId, entry.identity) === "read" &&
    offersFollowUp(
      storySessionsOf(launches.records, sourceId, entry.identity),
      hostOperations,
    );
  // The story's startup protects every story action here, as it does its
  // card; Review changes, between them, keeps its own availability.
  const startup = launches.storyStartupOf(sourceId, entry.identity);
  const reason =
    startup === undefined ? undefined : storyReasonIds(entry.identity).status;
  return (
    <SelectedStoryGroup
      reviewChanges={reviewChanges}
      work={
        offersWork(workActions) ? (
          <StartupFrame reason={reason}>
            <SelectedWorkActions
              sourceId={sourceId}
              target={work.source.ref}
              entry={entry}
              launches={launches}
              {...workActions}
            />
          </StartupFrame>
        ) : undefined
      }
    >
      <StartupFrame reason={reason}>
        <StoryNotes
          sourceId={sourceId}
          identity={entry.identity}
          title={entry.title}
        />
        {followsUp && (
          // Keyed by its story, apart from that story's kept start beside it.
          <TakenStoryFollowUp
            key={`follow-up ${entry.identity}`}
            story={entry}
            revision={work.revision}
            project={work.source.label}
            sourceId={sourceId}
            launches={launches}
          />
        )}
      </StartupFrame>
    </SelectedStoryGroup>
  );
}
