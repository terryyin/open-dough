// A card's open sessions (`./StoryCardLaunches.tsx`): newest first, each shown as
// Recently done shows it without the story the card already names, under
// how many of them need attention, when any do (`attentionSummary`), and, in
// a line of its own, how many hold unread reports, when any do
// (`unreadReportSummary`).

import type { LaunchWithState } from "./agentLaunch.ts";
import type { AgentAssignment } from "./agentAssignments.ts";
import { usePageSessions } from "./pageSessions.ts";
import { currentTerminalOf } from "./sessionAccess.ts";
import { sessionKey } from "./sessionReference.ts";
import { StorySessions } from "./SessionLists.tsx";
import { attentionSummary, unreadReportSummary } from "./sessionCounts.ts";

export function StoryCardSessions({
  sessions,
  launchedHere,
  storyCardAssignments,
  terminalInRow,
}: {
  // The story's sessions not marked done, oldest first.
  sessions: readonly LaunchWithState[];
  // The session the developer's own launch from the card just listed.
  launchedHere: string | undefined;
  storyCardAssignments: readonly AgentAssignment[];
  // Set on a Taken card, whose current terminal the Selected story actions
  // open (`./SelectedStoryActions.tsx`), so its entry offers no duplicate.
  terminalInRow: boolean;
}) {
  const attention = attentionSummary(sessions);
  const unreadReports = unreadReportSummary(sessions);
  return (
    <>
      {attention !== undefined && (
        <p className="story-card-attention">{attention}</p>
      )}
      {unreadReports !== undefined && (
        <p className="story-card-unread-reports">{unreadReports}</p>
      )}
      {sessions.length > 0 && (
        <CardSessionList
          sessions={sessions}
          launchedHere={launchedHere}
          storyCardAssignments={storyCardAssignments}
          terminalInRow={terminalInRow}
        />
      )}
    </>
  );
}

// Listed sessions are shown on the page, which says which host can open them.
function CardSessionList({
  terminalInRow,
  ...listed
}: {
  sessions: readonly LaunchWithState[];
  launchedHere: string | undefined;
  storyCardAssignments: readonly AgentAssignment[];
  terminalInRow: boolean;
}) {
  const { hostOperations } = usePageSessions();
  const rowTerminal = terminalInRow
    ? currentTerminalOf(listed.sessions, hostOperations)
    : undefined;
  return (
    <StorySessions
      {...listed}
      className="story-card-sessions"
      onStoryCard
      rowTerminal={rowTerminal && sessionKey(rowTerminal.session)}
    />
  );
}
