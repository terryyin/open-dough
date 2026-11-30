// A story's sessions as Intent's review scopes and the chosen session's own
// review: a session with a published record reads that record and offers its
// recorded runs; one without reads nothing and says so.

import { storySessionScopes } from "./storySessions.ts";
import type { LaunchRecord } from "./launchRecord.ts";
import { useCurrentPublishedSessions } from "./recentlyDoneShownLinks.ts";
import type { ReviewedWorkSubject } from "./reviewedWorkSubject.ts";
import type { UnreadComparison } from "./StoryReviewFeedback.tsx";
import { useStateKeyedBy } from "./stateKeyedBy.ts";
import { useStoryReviewSelection } from "./useStoryReviewSelection.ts";

// The whole story chooses no session.
const wholeStory: readonly string[] = [];

const unpublished: UnreadComparison = {
  failed: false,
  explanation: "This session published no comparison.",
};

export function useStorySessionScope({
  records,
  source,
  identity,
  round,
  enabled,
  keyedBy,
  opened,
}: {
  // This machine's retained launches, which name the story's sessions.
  readonly records?: readonly LaunchRecord[] | undefined;
  readonly source: string;
  readonly identity: string;
  readonly round: number;
  readonly enabled: boolean;
  // A changed key returns to the whole story.
  readonly keyedBy: string;
  // The sessions a card's opening chose, otherwise the whole story.
  readonly opened?: readonly string[] | undefined;
}) {
  // The chosen scope: the chosen sessions' keys, none for the whole story.
  const { value: chosen, set: choose } = useStateKeyedBy(
    opened ?? wholeStory,
    keyedBy,
  );
  // The one chosen session, while the scope holds at most one.
  const session = chosen.length === 1 ? chosen[0] : undefined;
  const onSession = (key: string | undefined) => {
    choose(key === undefined ? wholeStory : [key]);
  };
  const sessions = storySessionScopes(
    records,
    useCurrentPublishedSessions(source),
    source,
    identity,
  );
  const published = sessions.find(({ key }) => key === session)?.published;
  const subject: ReviewedWorkSubject | undefined =
    published === undefined ? undefined : { source, identity, published };
  const scopeKey = JSON.stringify([keyedBy, chosen]);
  const selection = useStoryReviewSelection({
    subject: subject ?? { source, identity },
    round,
    enabled: enabled && subject !== undefined,
    keyedBy: scopeKey,
  });
  const answer = selection.defaultReview;
  return {
    sessions,
    chosen,
    session,
    onSession,
    // The choice's own key, which changes with the chosen sessions.
    scopeKey,
    // The published session read, when one is chosen and listed.
    subject,
    // The chosen session's selection; the whole story has none.
    selection: session === undefined ? undefined : selection,
    unreadable:
      session !== undefined && published === undefined
        ? unpublished
        : undefined,
    // The chosen session's recorded runs, from its default answer.
    ranges:
      session !== undefined && answer?.kind === "published-session"
        ? answer.ranges
        : undefined,
  };
}
