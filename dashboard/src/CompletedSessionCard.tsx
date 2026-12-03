// One completed session on its story's card, the same in a Backlog or Taken
// card's Done history (`./StoryCardDoneSessions.tsx`) and in a Recently done
// story card (`./DoneStoryCard.tsx`): a session this machine retains, with its
// published record when it reports one, or a published record alone from
// another machine. From those facts the card decides its own actions: its
// review state (`./SessionReviewStateAction.tsx`), Review session changes for a
// published record, Open in Intent for a locally retained closed follow-up,
// and Follow up for a retained session. A retained session
// shows the shared Session entry (`./SessionEntry.tsx`), naming its story only
// when it is a follow-up rather than the card's own story's session. Each card
// names its closed follow-up or workflow and, for a retained session, its own
// recorded agent, human developer and AI tool; a published
// record alone carries no attribution, so it names none.
import { isOpen, launchSubject, type LaunchWithState } from "./agentLaunch.ts";
import type { ComponentProps } from "react";
import { followUpSessionKey } from "./followUpRequest.ts";
import { SessionFollowUp } from "./FollowUp.tsx";
import { isFollowUpSession } from "./followUpSessions.ts";
import { useOpenStoryChanges } from "./pageStoryReviewOpening.tsx";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import {
  reviewablePublished,
  reviewableSession,
} from "./recentlyDoneListing.ts";
import { ReviewChangesButton } from "./ReviewChangesButton.tsx";
import { launchKindName, sessionWorkflowName } from "./launchWorkflow.ts";
import { CompletedSessionCredit } from "./CompletedSessionCredit.tsx";
import { SessionEntry } from "./SessionEntry.tsx";
import { SessionReviewStateAction } from "./SessionReviewStateAction.tsx";
import { retainedSessionChoice } from "./storySessions.ts";
import { useStoryReviewStates } from "./storyReviewStates.ts";
import "./agent-launch.css";
import "./story-review.css";

// A completed session as its card reads it.
export type CompletedSession =
  | {
      readonly retained: LaunchWithState;
      // The published record the retained session reports to, when read.
      readonly published?: PublishedSessionRecord | undefined;
    }
  | {
      readonly retained?: undefined;
      readonly published: PublishedSessionRecord;
    };

export function CompletedSessionCard({
  session,
  story,
  project,
  sourceId,
  launches,
}: {
  readonly session: CompletedSession;
  // The identity of the story whose card lists the session.
  readonly story: string;
  // The project's name and source, and its sessions, for Follow up.
  readonly project: string;
  readonly sourceId: string;
  readonly launches: ComponentProps<typeof SessionFollowUp>["launches"];
}) {
  const states = useStoryReviewStates(sourceId, true);
  const openStoryChanges = useOpenStoryChanges();
  const { retained, published } = session;
  const reviewable =
    retained === undefined
      ? reviewablePublished(published)
      : reviewableSession(retained, published);
  const closedFollowUp =
    retained !== undefined && !isOpen(retained) && isFollowUpSession(retained);
  const reviewStory = published === undefined ? story : published.story;
  const reviewChoice =
    published !== undefined
      ? { published: published.sessionId }
      : closedFollowUp
        ? retainedSessionChoice(retained)
        : undefined;
  const actions = (
    <>
      {reviewable !== undefined && (
        <SessionReviewStateAction
          story={story}
          session={reviewable}
          states={states}
        />
      )}
      {reviewStory !== undefined && reviewChoice !== undefined && (
        <ReviewChangesButton
          label={
            published === undefined
              ? "Open in Intent"
              : "Review session changes"
          }
          onClick={() => {
            openStoryChanges?.({
              project: sourceId,
              identity: reviewStory,
              sessions: [followUpSessionKey(reviewChoice)],
            });
          }}
        />
      )}
      {retained !== undefined && (
        <SessionFollowUp
          record={retained}
          project={project}
          sourceId={sourceId}
          launches={launches}
        />
      )}
    </>
  );
  if (retained !== undefined) {
    return (
      <SessionEntry
        record={retained}
        placement={{
          kind: "completed",
          cardNamesStory: ownSession(retained, story),
          facts: (
            <>
              <p className="session-workflow">
                {closedFollowUp
                  ? "Follow-up"
                  : launchKindName(retained.request.workflow)}
              </p>
              <CompletedSessionCredit record={retained} />
            </>
          ),
          actions,
        }}
      />
    );
  }
  const name = `${publishedSessionTitle} ${published.sessionId}`;
  return (
    <article className="session-entry" aria-label={name} tabIndex={-1}>
      <h3>{publishedSessionTitle}</h3>
      <p className="record-identity">{published.sessionId}</p>
      <p className="session-workflow">
        {sessionWorkflowName(published.workflow)}
      </p>
      <p className="quiet">
        Closed <time dateTime={published.closedAt}>{published.closedAt}</time>
      </p>
      <div className="session-entry-controls">{actions}</div>
    </article>
  );
}

const publishedSessionTitle = "Published session";

// A session of the card's own story, which the card already names; a follow-up
// names the story it follows up.
const ownSession = ({ request }: LaunchWithState, story: string) =>
  request.workflow !== "ad-hoc" && launchSubject(request).identity === story;
