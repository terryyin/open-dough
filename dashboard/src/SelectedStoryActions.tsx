// The Dashboard actions for the page's selected story (ADR 0008): reads the
// selection and the published Taken entry, and selects nothing itself.

import { isOpen, storyCardSessionsOf, storySessionsOf } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import type { DoneDetail } from "./doneDetails.ts";
import type { NamedDoneRecord } from "./doneStories.ts";
import { StoryFollowUp, TakenStoryFollowUp } from "./FollowUp.tsx";
import { sessionAccessControl } from "./LaunchSession.tsx";
import { useStorySelection } from "./pageStorySelection.tsx";
import { usePageSessions } from "./pageSessions.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { reviewableSessions, type Listed } from "./recentlyDoneListing.ts";
import { currentTerminalOf, offersFollowUp } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import { SelectedKeptStart } from "./SelectedKeptStart.tsx";
import { StartupFrame } from "./StartupFrame.tsx";
import { StoryReviewStateAction } from "./StoryReviewStateAction.tsx";
import { useStoryReviewStates } from "./storyReviewStates.ts";
import { storyReasonIds } from "./storyReasons.ts";

const terminal = sessionAccessControl.terminal;

export function SelectedStoryActions({
  sourceId,
  work,
  launches,
  selectedDone,
  doneDetailOf,
  doneRevision = "",
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launches: MachineSessions;
  // The selected Recently done entry from the listed records, before paging.
  readonly selectedDone: Listed | undefined;
  // The shared projection's cached body for that entry, read at `doneRevision`.
  readonly doneDetailOf?: ((record: NamedDoneRecord) => DoneDetail) | undefined;
  readonly doneRevision?: string | undefined;
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
  const reviewStates = useStoryReviewStates(sourceId, true);
  const { openSession, hostOperations } = usePageSessions();
  const taken = work?.taken.find(
    (entry) => entry.identity === selectedIdentity,
  );
  const sessions =
    taken && storyCardSessionsOf(launches.launched, sourceId, taken.identity);
  const current = sessions && currentTerminalOf(sessions, hostOperations);
  const kept =
    taken && launches.keptStartOf(sourceId, taken.identity, "execution");
  // Whole-story Follow up reads every session the story retains.
  const retained =
    taken && storySessionsOf(launches.records, sourceId, taken.identity);
  const followsUp =
    retained !== undefined && offersFollowUp(retained, hostOperations);
  const takenStory =
    taken !== undefined &&
    work !== undefined &&
    (current !== undefined || kept !== undefined || followsUp)
      ? { entry: taken, work, current, kept, followsUp }
      : undefined;
  // The click handler closes over this binding. A property read inside it is
  // not narrowed, so the action keeps the session this render offered.
  const terminalSession =
    takenStory !== undefined && takenStory.current !== undefined
      ? takenStory.current
      : undefined;
  if (takenStory === undefined && selectedDone === undefined) return null;
  const doneDetail =
    selectedDone === undefined || doneDetailOf === undefined
      ? undefined
      : doneDetailOf(selectedDone.record);
  const doneStory =
    doneDetail?.status === "read" ? doneDetail.story : undefined;
  const doneSessions =
    selectedDone === undefined
      ? []
      : selectedDone.sessions.filter((session) => !isOpen(session));
  // The story's startup protects its Taken actions, as it does its card.
  const startup =
    takenStory === undefined
      ? undefined
      : launches.storyStartupOf(sourceId, takenStory.entry.identity);
  return (
    <div
      role="group"
      aria-label="Selected story actions"
      className="selected-story-actions"
    >
      {takenStory !== undefined && (
        <StartupFrame
          reason={
            startup === undefined
              ? undefined
              : storyReasonIds(takenStory.entry.identity).status
          }
        >
          {takenStory.kept !== undefined && (
            // Keyed by its story, so its dialog and launch stay with that story.
            <SelectedKeptStart
              key={takenStory.entry.identity}
              sourceId={sourceId}
              entry={takenStory.entry}
              kept={takenStory.kept}
              hasOpenSession={sessions !== undefined && sessions.length > 0}
              launches={launches}
            />
          )}
          {/* Keyed by its session, so a Side panel opened for another session
          returns the keyboard to its own fallback once this one is gone. */}
          {terminalSession !== undefined && (
            <DashboardActionButton
              key={sessionKey(terminalSession.session)}
              name={terminal.label}
              icon={terminal.icon}
              onClick={(event) => {
                openSession({
                  record: terminalSession,
                  control: event.currentTarget,
                  access: "terminal",
                });
              }}
            />
          )}
          {takenStory.followsUp && (
            // Keyed by its story, apart from that story's kept start beside it.
            <TakenStoryFollowUp
              key={`follow-up ${takenStory.entry.identity}`}
              story={takenStory.entry}
              revision={takenStory.work.revision}
              project={takenStory.work.source.label}
              sourceId={sourceId}
              launches={launches}
            />
          )}
        </StartupFrame>
      )}
      {doneStory !== undefined && work !== undefined && (
        // Keyed by its story, so an open composer and an in-flight request
        // stay with the story that started them.
        <StoryFollowUp
          key={`done ${doneStory.identity}`}
          story={doneStory}
          revision={doneRevision}
          sessions={doneSessions}
          project={work.source.label}
          sourceId={sourceId}
          launches={launches}
        />
      )}
      {selectedDone !== undefined && (
        <StoryReviewStateAction
          key={selectedDone.record.identity}
          identity={selectedDone.record.identity}
          sessions={reviewableSessions(selectedDone)}
          states={reviewStates}
        />
      )}
    </div>
  );
}
