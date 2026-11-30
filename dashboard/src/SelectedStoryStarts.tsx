// The Dashboard action row's Starts for the page's selected story: only a
// Backlog story the published work names offers them. The row reads the
// selection and never sets it (ADR 0008). While the story starts, its Starts
// are described by its card's startup status, as the card's frame does.
import { useStorySelection } from "./pageStorySelection.tsx";
import { ProtectedFrameReason } from "./protectedFrame.ts";
import type { PublishedWork } from "./publishedWork.ts";
import {
  dependencyStartReason,
  startEligibilityOf,
} from "./startEligibility.ts";
import { storyCardIds } from "./storyCardIds.ts";
import type { StoryStartLaunches } from "./storyStartGate.ts";
import { StoryStarts } from "./StoryStarts.tsx";

export function SelectedStoryStarts({
  sourceId,
  work,
  launches,
}: {
  readonly sourceId: string;
  readonly work: PublishedWork | undefined;
  readonly launches: StoryStartLaunches;
}) {
  const { selectedIdentity } = useStorySelection(sourceId);
  const entry = work?.backlog.find(
    ({ identity }) => identity === selectedIdentity,
  );
  if (entry === undefined) return null;
  const statusId = storyCardIds(entry.identity).startupStatus;
  const starting = launches.storyStartupOf(sourceId, entry.identity);
  return (
    <ProtectedFrameReason value={starting === undefined ? undefined : statusId}>
      <StoryStarts
        sourceId={sourceId}
        entry={entry}
        launches={launches}
        offersStart
        dependencyProblem={dependencyStartReason(startEligibilityOf(entry))}
        statusId={statusId}
        label="Selected story actions"
        inDashboardActions
      />
    </ProtectedFrameReason>
  );
}
