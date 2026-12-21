// Whether a Recently done sessions row's session still needs review: the same
// session, with the same completion, as its done story's card counts.

import type { LaunchWithState } from "./agentLaunch.ts";
import { useStoryPublishedSessions } from "./publishedSessionsOnPage.tsx";
import { publishedRecordOf, reviewableSession } from "./recentlyDoneListing.ts";
import { sessionReviewed, useStoryReviewStates } from "./storyReviewStates.ts";

export function useRowNeedsReview(
  record: LaunchWithState,
  completedStory: string | undefined,
  // Whether the row shows its review at all.
  observed: boolean,
): boolean {
  const { source } = record.request;
  const { reviewed } = useStoryReviewStates(source, observed);
  const story = observed ? completedStory : undefined;
  const published = useStoryPublishedSessions(source, story);
  const reviewable = reviewableSession(
    record,
    publishedRecordOf(record, published.sessions),
  );
  return (
    story !== undefined &&
    !published.reading &&
    reviewed !== undefined &&
    reviewable !== undefined &&
    !sessionReviewed(reviewed.get(story), reviewable)
  );
}
