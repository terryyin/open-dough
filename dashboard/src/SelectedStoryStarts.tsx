// The Dashboard action row's Starts for the selected Backlog story
// (`./SelectedStoryActions.tsx`). While the story starts, its Starts are
// described by its card's startup status, as the card's frame does.
import { ProtectedFrameReason, storyStartupReason } from "./protectedFrame.ts";
import type { WorkEntry } from "./publishedWork.ts";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";
import { storyCardIds } from "./storyCardIds.ts";
import type { StoryStartLaunches } from "./storyStartGate.ts";
import { StoryStarts } from "./StoryStarts.tsx";

// The row's Starts for a Backlog story.
export function BacklogStoryStarts({
  sourceId,
  entry,
  launches,
}: {
  readonly sourceId: string;
  readonly entry: WorkEntry;
  readonly launches: StoryStartLaunches;
}) {
  return (
    <ProtectedFrameReason
      value={storyStartupReason(launches, sourceId, entry.identity)}
    >
      <StoryStarts
        sourceId={sourceId}
        entry={entry}
        launches={launches}
        dependencyProblem={dependencyStartReason(startEligibilityOf(entry))}
        statusId={storyCardIds(entry.identity).startupStatus}
      />
    </ProtectedFrameReason>
  );
}
