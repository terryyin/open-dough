// The Dashboard actions for the page's selected story (ADR 0008): reads the
// selection and the published Taken entry, and selects nothing itself.

import { storyCardSessionsOf } from "./agentLaunch.ts";
import type { MachineSessions } from "./agentLaunches.ts";
import { DashboardAction } from "./DashboardAction.tsx";
import { Icon } from "./Icon.tsx";
import { sessionAccessControl } from "./LaunchSession.tsx";
import { useStorySelection } from "./pageStorySelection.tsx";
import { usePageSessions } from "./pageSessions.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { currentTerminalOf } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";

const terminal = sessionAccessControl.terminal;

export function SelectedStoryActions({
  sourceId,
  work,
  launched,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launched: MachineSessions["launched"];
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
  const { openSession, hostOperations } = usePageSessions();
  const taken = work?.taken.find(
    (entry) => entry.identity === selectedIdentity,
  );
  const current =
    taken &&
    currentTerminalOf(
      storyCardSessionsOf(launched, sourceId, taken.identity),
      hostOperations,
    );
  if (current === undefined) return null;
  return (
    <div
      role="group"
      aria-label="Selected story actions"
      className="selected-story-actions"
    >
      {/* Keyed by its session, so a Side panel opened for another session
          returns the keyboard to its own fallback once this one is gone. */}
      <DashboardAction key={sessionKey(current.session)} name={terminal.label}>
        <button
          type="button"
          className="frame-button"
          aria-label={terminal.label}
          onClick={(event) => {
            openSession({
              record: current,
              control: event.currentTarget,
              access: "terminal",
            });
          }}
        >
          <Icon icon={terminal.icon} />
          <span className="dashboard-action-label">{terminal.label}</span>
        </button>
      </DashboardAction>
    </div>
  );
}
