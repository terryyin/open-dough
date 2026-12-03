// A card's ongoing sessions (`./StoryCardLaunches.tsx`): newest first, each the
// shared Session entry (`./SessionEntry.tsx`) without the story the card
// already names, under how many of them need attention, when any do
// (`attentionSummary`), and, in a line of its own, how many hold unread
// reports, when any do (`unreadReportSummary`). The entry the developer's own
// launch from the card just listed takes the keyboard.

import type { LaunchWithState } from "./agentLaunch.ts";
import type { AgentAssignment } from "./agentAssignments.ts";
import { attentionSummary, unreadReportSummary } from "./sessionCounts.ts";
import { sessionKey } from "./sessionReference.ts";
import { SessionEntry } from "./SessionEntry.tsx";

export function StoryCardSessions({
  sessions,
  launchedHere,
  storyCardAssignments,
}: {
  // The story's sessions not marked done, oldest first.
  sessions: readonly LaunchWithState[];
  // The session the developer's own launch from the card just listed.
  launchedHere: string | undefined;
  storyCardAssignments: readonly AgentAssignment[];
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
        <ol className="story-card-sessions" aria-label="Sessions">
          {sessions.toReversed().map((record) => (
            <li key={sessionKey(record.session)}>
              <SessionEntry
                record={record}
                placement={{
                  kind: "ongoing",
                  assignments: storyCardAssignments,
                  takesFocus: launchedHere === sessionKey(record.session),
                }}
              />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
