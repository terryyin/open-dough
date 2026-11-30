// The Dashboard actions for the page's selected story (ADR 0008): reads the
// selection and the published Taken entry, and selects nothing itself.

import { storyCardSessionsOf } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { DashboardActionButton } from "./DashboardAction.tsx";
import { sessionAccessControl } from "./LaunchSession.tsx";
import { useStorySelection } from "./pageStorySelection.tsx";
import { usePageSessions } from "./pageSessions.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { currentTerminalOf } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import { SelectedKeptStart } from "./SelectedKeptStart.tsx";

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
  if (taken === undefined || (current === undefined && kept === undefined))
    return null;
  return (
    <div
      role="group"
      aria-label="Selected story actions"
      className="selected-story-actions"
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
    </div>
  );
}
