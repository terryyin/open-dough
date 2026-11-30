// The Dashboard actions for the page's selected story (ADR 0008): reads the
// selection and the published Taken entry, and selects nothing itself.

import { storyCardSessionsOf, storySessionsOf } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { TakenStoryFollowUp } from "./FollowUp.tsx";
import { sessionAccessControl } from "./LaunchSession.tsx";
import { useStorySelection } from "./pageStorySelection.tsx";
import { usePageSessions } from "./pageSessions.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { currentTerminalOf, offersFollowUp } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import { SelectedKeptStart } from "./SelectedKeptStart.tsx";
import { StartupFrame } from "./StartupFrame.tsx";
import { storyReasonIds } from "./storyReasons.ts";

const terminal = sessionAccessControl.terminal;

export function SelectedStoryActions({
  sourceId,
  work,
  launches,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launches: MachineSessions;
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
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
  if (
    taken === undefined ||
    work === undefined ||
    (current === undefined && kept === undefined && !followsUp)
  )
    return null;
  // The story's startup protects every action here, as it does its card.
  const startup = launches.storyStartupOf(sourceId, taken.identity);
  return (
    <div
      role="group"
      aria-label="Selected story actions"
      className="selected-story-actions"
    >
      <StartupFrame
        reason={
          startup === undefined
            ? undefined
            : storyReasonIds(taken.identity).status
        }
      >
        {kept !== undefined && (
          // Keyed by its story, so its dialog and launch stay with that story.
          <SelectedKeptStart
            key={taken.identity}
            sourceId={sourceId}
            entry={taken}
            kept={kept}
            hasOpenSession={sessions !== undefined && sessions.length > 0}
            launches={launches}
          />
        )}
        {/* Keyed by its session, so a Side panel opened for another session
          returns the keyboard to its own fallback once this one is gone. */}
        {current !== undefined && (
          <DashboardActionButton
            key={sessionKey(current.session)}
            name={terminal.label}
            icon={terminal.icon}
            onClick={(event) => {
              openSession({
                record: current,
                control: event.currentTarget,
                access: "terminal",
              });
            }}
          />
        )}
        {followsUp && (
          // Keyed by its story, apart from that story's kept start beside it.
          <TakenStoryFollowUp
            key={`follow-up ${taken.identity}`}
            story={taken}
            revision={work.revision}
            project={work.source.label}
            sourceId={sourceId}
            launches={launches}
          />
        )}
      </StartupFrame>
    </div>
  );
}
