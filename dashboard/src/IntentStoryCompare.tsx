// A story opens its published comparison with available landing choices;
// Refresh sits in the comparison details (`./IntentComparisonBar.tsx`).
import {
  ComparisonInclusion,
  type ComparisonChoice,
} from "./StoryReviewComparison.tsx";
import { launchKindName } from "./launchWorkflow.ts";
import { PublishedRangeSwitch } from "./StoryReviewSessionRuns.tsx";
import type { ReviewRunChoice } from "./storyReviewLandedRun.ts";
import type { SessionScope } from "./storySessions.ts";
import { IntentScopeSelect } from "./IntentScopeSelect.tsx";

export type StoryCompare = {
  readonly shown: ComparisonChoice | undefined;
  readonly isDefault: boolean;
  readonly runs: readonly ReviewRunChoice[];
  readonly selectedRun: ReviewRunChoice | undefined;
  readonly chosenRun: string | undefined;
  readonly onRun: (run: string) => void;
  readonly onWholeStory: () => void;
  readonly includeMergedChanges: boolean | undefined;
  readonly onIncludeMergedChanges: (include: boolean) => void;
  readonly onRefresh: () => void;
  readonly reading: boolean;
  // The story's sessions, oldest first, and the chosen ones' keys; none
  // chosen is the whole story.
  readonly sessions?: readonly SessionScope[];
  readonly chosen?: readonly string[];
  readonly onChosen?: (chosen: readonly string[]) => void;
  // A chosen session's recorded runs, and the chosen one's position key.
  readonly ranges?: number;
  readonly runKey?: string | undefined;
};

// A landed run's name: its launch kind and, when known, when it launched.
export function landedRunName(run: ReviewRunChoice) {
  return [
    launchKindName(run.workflow),
    ...(run.launchedAt === undefined
      ? []
      : [new Date(run.launchedAt).toLocaleString()]),
  ].join(" — ");
}

export function IntentStoryCompare({
  compare,
}: {
  readonly compare: StoryCompare;
}) {
  const sessions = compare.sessions ?? [];
  const runs = compare.runs.map((run) => ({
    key: run.key,
    label: [
      landedRunName(run),
      run.comparison?.revision.slice(0, 8) ?? "No published comparison",
    ].join(" — "),
  }));
  return (
    <div className="intent-story-compare" aria-label="Compare" role="group">
      {(sessions.length > 0 || runs.length > 0) && (
        <IntentScopeSelect
          sessions={sessions}
          runs={runs}
          selectedRun={compare.chosenRun}
          chosen={compare.chosen ?? []}
          onChosen={compare.onChosen}
          onWholeStory={compare.onWholeStory}
          onRun={compare.onRun}
        />
      )}
      {compare.ranges !== undefined && (
        <PublishedRangeSwitch
          ranges={compare.ranges}
          selected={compare.runKey}
          onSelect={compare.onRun}
        />
      )}
      {compare.selectedRun?.comparison === undefined &&
        compare.selectedRun?.launchedAt !== undefined && (
          <p>
            {launchKindName(compare.selectedRun.workflow)} launched{" "}
            <time dateTime={compare.selectedRun.launchedAt}>
              {new Date(compare.selectedRun.launchedAt).toLocaleString()}
            </time>
            .
          </p>
        )}
      {compare.includeMergedChanges !== undefined && (
        <ComparisonInclusion
          label="Include merged changes"
          included={compare.includeMergedChanges}
          disabled={compare.reading}
          onInclude={compare.onIncludeMergedChanges}
        />
      )}
    </div>
  );
}
