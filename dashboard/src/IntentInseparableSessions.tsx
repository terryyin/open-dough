// Sessions chosen together that cannot be combined
// (`../server/publishedSessionsCombined.ts`): the session whose changes need
// work left out of the choice is named as the Review scope names it, and each
// chosen session's own comparison is offered, narrowing the choice to it.
import { Fragment } from "react";
import type { LensComparison } from "./IntentStoryComparison.tsx";
import {
  inseparableExplanation,
  type StoryReview,
} from "./storyReviewContract.ts";
import type { SessionScope } from "./storySessions.ts";

// The explanation naming the session that needs left-out work, and the
// chosen sessions offered on their own, when the review could not combine
// them.
export function inseparableSessionsOf(
  review: Extract<StoryReview, { kind: "landing-unavailable" }>,
  sessions: readonly SessionScope[] | undefined,
) {
  const { inseparable } = review;
  if (inseparable === undefined) return {};
  const scopeOf = (uuid: string) =>
    sessions?.find(({ published }) => published === uuid);
  const needing = scopeOf(inseparable.session);
  return {
    ...(needing === undefined
      ? {}
      : { explanation: inseparableExplanation(needing.label) }),
    offered: inseparable.sessions.flatMap((uuid) => scopeOf(uuid) ?? []),
  };
}

export function InseparableSessions({
  comparison,
}: {
  readonly comparison: LensComparison;
}) {
  if (comparison.state !== "unavailable") return null;
  const { offered = [], compare } = comparison;
  const onChosen = compare?.onChosen;
  if (offered.length === 0 || onChosen === undefined) return null;
  return (
    <p role="group" aria-label="Each chosen session on its own">
      Review each chosen session on its own:
      {offered.map(({ key, label }) => (
        <Fragment key={key}>
          {" "}
          <button
            type="button"
            onClick={() => {
              onChosen([key]);
            }}
          >
            {label}
          </button>
        </Fragment>
      ))}
    </p>
  );
}
