// A done story's review state, from the project's shared states
// (`./storyReviewStates.ts`) and its reviewable sessions. The toolbar
// (`./SelectedStoryActions.tsx`) offers Mark as reviewed, or Reviewed asking
// "Unreview this story?". The card keeps the Partially reviewed fact. Marking
// the story marks every current session; unreviewing it unmarks them all.
import { CircleCheck } from "lucide-react";
import { ReviewStateControl } from "./ReviewStateControl.tsx";
import {
  storyReviewStatus,
  type ReviewableSession,
  type StoryReviewStates,
} from "./storyReviewStates.ts";

function statusOf(
  identity: string,
  sessions: readonly ReviewableSession[],
  states: StoryReviewStates,
) {
  return states.reviewed === undefined
    ? undefined
    : storyReviewStatus(states.reviewed.get(identity), sessions);
}

export function StoryReviewPartial({
  identity,
  sessions,
  states,
}: {
  readonly identity: string;
  readonly sessions: readonly ReviewableSession[];
  readonly states: StoryReviewStates;
}) {
  if (statusOf(identity, sessions, states) !== "partial") return null;
  return <span className="story-review-state-partial">Partially reviewed</span>;
}

export function StoryReviewStateAction({
  identity,
  sessions,
  states,
}: {
  readonly identity: string;
  readonly sessions: readonly ReviewableSession[];
  readonly states: StoryReviewStates;
}) {
  const status = statusOf(identity, sessions, states);
  return (
    <ReviewStateControl
      reviewed={status === undefined ? undefined : status === "reviewed"}
      question="Unreview this story?"
      change={(reviewed) => states.change({ identity, reviewed })}
      icon={CircleCheck}
    />
  );
}
