// A story's sessions as Intent's review scopes and the chosen session's own
// review: a session with a published record reads that record and offers its
// recorded runs; one without reads nothing and says so, by its scope label
// when chosen with others.

import { storySessionScopes, type SessionScope } from "./storySessions.ts";
import type { LaunchRecord } from "./launchRecord.ts";
import type { ReviewedWorkSubject } from "./reviewedWorkSubject.ts";
import { unpublishedAmongExplanation } from "./storyReviewContract.ts";
import type { StorySessionsHistory } from "./storySessionsHistory.ts";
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
  sessionsHistory,
  source,
  identity,
  round,
  enabled,
  keyedBy,
  opened,
}: {
  // This machine's retained launches, which name the story's sessions.
  readonly records?: readonly LaunchRecord[] | undefined;
  readonly sessionsHistory: StorySessionsHistory;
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
  // The one chosen session, while the scope holds exactly one.
  const session = chosen.length === 1 ? chosen[0] : undefined;
  const sessions = storySessionScopes(
    records,
    sessionsHistory.published,
    source,
    identity,
    sessionsHistory.unread,
  );
  // The chosen sessions' published UUIDs, oldest first, while each has one;
  // several are read together as one combined comparison.
  const listed = sessions.filter(({ key }) => chosen.includes(key));
  const uuids = listed.flatMap(({ published }) =>
    published === undefined ? [] : [published],
  );
  const [published, ...together] =
    chosen.length > 0 && uuids.length === chosen.length ? uuids : [];
  const subject: ReviewedWorkSubject | undefined =
    published === undefined
      ? undefined
      : {
          source,
          identity,
          published,
          ...(together.length === 0 ? {} : { together }),
        };
  const scopeKey = JSON.stringify([keyedBy, chosen]);
  const selection = useStoryReviewSelection({
    subject: subject ?? { source, identity },
    round,
    enabled: enabled && subject !== undefined,
    keyedBy: scopeKey,
  });
  const answer = selection.defaultReview;
  const sessionsReading = sessionsHistory.story === "reading";
  return {
    sessions,
    // Whether some of the story's sessions may be missing.
    sessionsReading,
    chosen,
    session,
    // Chooses the sessions to review together, none for the whole story.
    onChosen: (keys: readonly string[]) => {
      // An explicit range or run keeps its session as the source. Choosing
      // that session itself restores the session's default comparison.
      if (
        keys.length === 1 &&
        keys[0] === session &&
        selection.chosenRun !== undefined
      ) {
        selection.onDefault();
      }
      choose(keys);
    },
    // The choice's own key, which changes with the chosen sessions.
    scopeKey,
    // The chosen sessions' read, when each is listed with a published record.
    subject,
    // The chosen sessions' selection; the whole story has none.
    selection: chosen.length === 0 ? undefined : selection,
    unreadable:
      chosen.length === 0 ||
      published !== undefined ||
      // A chosen session not listed yet may still be read.
      (sessionsReading && listed.length < chosen.length)
        ? undefined
        : unreadableChoice(chosen, listed),
    // One chosen session's recorded runs, from its default answer.
    ranges:
      session !== undefined && answer?.kind === "published-session"
        ? answer.ranges
        : undefined,
  };
}

// Why the chosen sessions read nothing: several name their first member
// without a published record; one, or an unlisted member, says so plainly.
function unreadableChoice(
  chosen: readonly string[],
  listed: readonly SessionScope[],
): UnreadComparison {
  const missing = listed.find(({ published }) => published === undefined);
  return chosen.length > 1 && missing !== undefined
    ? { failed: false, explanation: unpublishedAmongExplanation(missing.label) }
    : unpublished;
}
