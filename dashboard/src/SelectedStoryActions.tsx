// The Dashboard actions for the page's selected story (ADR 0008), in one
// group: a Backlog story's Starts (`./SelectedBacklogStarts.tsx`) or a Taken
// story's kept Start (`./SelectedKeptStart.tsx`) and current terminal, then
// Inspect story for a Backlog or Taken story (`./SelectedStoryInspect.tsx`),
// Notes for any story the published work names, including a Recently done
// one, a Taken story's whole-story Follow up, and a completed story's
// whole-story Follow up and review. A selection no published entry names
// offers nothing. The row reads the selection and the published work, and
// selects nothing itself. A completed story's body is the one the page
// already read (`./doneStoriesRead.ts`).

import type { ComponentProps, ReactNode } from "react";
import { isOpen, storyCardSessionsOf, storySessionsOf } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { useDoneStoryRead } from "./doneStoriesRead.ts";
import { StoryFollowUp, TakenStoryFollowUp } from "./FollowUp.tsx";
import { sessionAccessControl } from "./LaunchSession.tsx";
import { useStorySelection } from "./pageStorySelection.tsx";
import { usePageSessions } from "./pageSessions.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { reviewableSessions, type Listed } from "./recentlyDoneListing.ts";
import { SelectedBacklogStarts } from "./SelectedBacklogStarts.tsx";
import { SelectedKeptStart } from "./SelectedKeptStart.tsx";
import { selectedEntryOf } from "./selectedEntry.ts";
import { SelectedStoryInspect } from "./SelectedStoryInspect.tsx";
import { currentTerminalOf, offersFollowUp } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";
import { StartupFrame } from "./StartupFrame.tsx";
import { StoryNotes } from "./StoryNotesControl.tsx";
import { StoryReviewStateAction } from "./StoryReviewStateAction.tsx";
import { useStoryReviewStates } from "./storyReviewStates.ts";
import { storyReasonIds } from "./storyReasons.ts";

const terminal = sessionAccessControl.terminal;

function SelectedStoryGroup({ children }: { readonly children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label="Selected story actions"
      className="selected-story-actions"
    >
      {/* Divides the row's navigation before it from the story's actions. */}
      <div
        role="separator"
        aria-orientation="vertical"
        className="selected-story-separator"
      />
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
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launches: ComponentProps<typeof SelectedBacklogStarts>["launches"] &
    ComponentProps<typeof TakenStoryFollowUp>["launches"] &
    ComponentProps<typeof StoryFollowUp>["launches"] &
    Pick<MachineSessions, "launched" | "records" | "storyStartupOf">;
  // The selected Recently done entry from the listed records, before paging.
  readonly selectedDone?: Listed | undefined;
  // The catalog revision that entry's body was read at.
  readonly doneRevision?: string | undefined;
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
  const reviewStates = useStoryReviewStates(sourceId, true);
  const { openSession, hostOperations } = usePageSessions();
  const selected = selectedEntryOf(work, selectedIdentity);
  // A Recently done story's body is its done record's, once the page has
  // read it, as its card shows it; the row reads no record itself.
  const done = useDoneStoryRead(
    sourceId,
    selected?.stage === "done" ? selected.record : undefined,
  );
  if (work === undefined || selected === undefined) return null;
  if (selected.stage === "done") {
    const doneSessions =
      selectedDone === undefined
        ? []
        : selectedDone.sessions.filter((session) => !isOpen(session));
    return (
      <SelectedStoryGroup>
        <StoryNotes
          sourceId={sourceId}
          identity={selected.identity}
          title={done?.title ?? selected.identity}
          inDashboardActions
        />
        {done !== undefined && selectedDone !== undefined && (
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
        {selectedDone !== undefined && (
          <StoryReviewStateAction
            key={selectedDone.record.identity}
            identity={selectedDone.record.identity}
            sessions={reviewableSessions(selectedDone)}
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
  const hasOpenSession = sessions.length > 0;
  const current = taken
    ? currentTerminalOf(sessions, hostOperations)
    : undefined;
  // The click handler closes over this binding. A property read inside it is
  // not narrowed, so the action keeps the session this render offered.
  const terminalSession = current;
  const kept = taken
    ? launches.keptStartOf(sourceId, entry.identity, "execution")
    : undefined;
  // Whole-story Follow up reads every session the story retains.
  const followsUp =
    taken &&
    offersFollowUp(
      storySessionsOf(launches.records, sourceId, entry.identity),
      hostOperations,
    );
  // The story's startup protects every action here, as it does its card.
  const startup = launches.storyStartupOf(sourceId, entry.identity);
  return (
    <SelectedStoryGroup>
      <StartupFrame
        reason={
          startup === undefined
            ? undefined
            : storyReasonIds(entry.identity).status
        }
      >
        {selected.stage === "backlog" && (
          // Keyed by its story, so its dialogs and launches stay with it.
          <SelectedBacklogStarts
            key={`starts ${entry.identity}`}
            sourceId={sourceId}
            entry={entry}
            hasOpenSession={hasOpenSession}
            dependencyProblem={dependencyStartReason(startEligibilityOf(entry))}
            launches={launches}
          />
        )}
        {kept !== undefined && (
          // Keyed by its story, so its dialog and launch stay with that story.
          <SelectedKeptStart
            key={entry.identity}
            sourceId={sourceId}
            entry={entry}
            kept={kept}
            hasOpenSession={hasOpenSession}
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
        <SelectedStoryInspect
          key={`inspect ${entry.identity}`}
          sourceId={sourceId}
          identity={entry.identity}
        />
        <StoryNotes
          sourceId={sourceId}
          identity={entry.identity}
          title={entry.title}
          inDashboardActions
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
