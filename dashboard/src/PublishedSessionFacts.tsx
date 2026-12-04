// What a published session record alone shows, the same in a Recently done
// card (`./CompletedSessionCard.tsx`) and in Session history
// (`./SessionHistory.tsx`): its UUID, workflow, story when the listing does not
// already name it, and close time. A published record carries no attribution.
import { sessionWorkflowName } from "./launchWorkflow.ts";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";

export const publishedSessionTitle = "Published session";

export const publishedSessionName = ({ sessionId }: PublishedSessionRecord) =>
  `${publishedSessionTitle} ${sessionId}`;

export function PublishedSessionFacts({
  session,
  namesStory = false,
}: {
  readonly session: PublishedSessionRecord;
  // Set where the listing does not already name the record's story.
  readonly namesStory?: boolean;
}) {
  return (
    <>
      <p className="record-identity">{session.sessionId}</p>
      <p className="session-workflow">
        {sessionWorkflowName(session.workflow)}
      </p>
      {namesStory && session.story !== undefined && <p>{session.story}</p>}
      <p className="quiet">
        Closed <time dateTime={session.closedAt}>{session.closedAt}</time>
      </p>
    </>
  );
}
