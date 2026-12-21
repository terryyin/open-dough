// A story opens its published comparison with available landing choices;
// Refresh sits in the comparison details (`./IntentComparisonBar.tsx`).
import type { ComparisonChoice } from "./StoryReviewComparison.tsx";
import { launchKindName } from "./launchWorkflow.ts";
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
  // Whether some of the story's sessions may be missing, still being read.
  readonly sessionsReading: boolean;
  readonly chosen?: readonly string[];
  readonly onChosen?: (chosen: readonly string[]) => void;
  // The number of ranges in a chosen session's published comparison.
  readonly ranges?: number;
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
  const { includeMergedChanges, sessionsReading } = compare;
  const mergedChanges =
    includeMergedChanges === undefined
      ? undefined
      : {
          included: includeMergedChanges,
          disabled: compare.reading,
          onInclude: compare.onIncludeMergedChanges,
        };
  return (
    <div className="intent-story-compare" aria-label="Compare" role="group">
      {(sessions.length > 0 ||
        sessionsReading ||
        runs.length > 0 ||
        mergedChanges !== undefined) && (
        <IntentScopeSelect
          sessions={sessions}
          sessionsReading={sessionsReading}
          runs={runs}
          ranges={compare.ranges ?? 0}
          chosenRun={compare.chosenRun}
          chosen={compare.chosen ?? []}
          onChosen={compare.onChosen}
          onWholeStory={compare.onWholeStory}
          onRun={compare.onRun}
          mergedChanges={mergedChanges}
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
    </div>
  );
}
