// Intent's persistent header for project evidence or a selected story.
// A story's status row holds its status, identifier and comparison summary;
// its comparison bar holds the files toggle and comparison choice above the
// reading pane.

import { useId, type ReactNode } from "react";
import { IntentStoryCompare } from "./IntentStoryCompare.tsx";
import {
  ComparisonSummary,
  IntentComparisonBar,
} from "./IntentComparisonBar.tsx";
import { compareOf } from "./IntentStoryComparison.tsx";
import type { StorySummary } from "./IntentStorySummary.tsx";
import { useReviewDetailsPlace } from "./StoryReviewDetailsSection.tsx";
import { shortRevision } from "./publishedWork.ts";
import { intentStoryHeadingMarks } from "./storyCardFocus.ts";

// A selected story's status row, title and comparison bar; its details start
// collapsed for each story.
function SelectedStoryHeading({
  summary,
  source,
  filesToggle,
}: {
  readonly summary: StorySummary;
  readonly source: string;
  readonly filesToggle: ReactNode;
}) {
  const { story } = summary;
  const compare = compareOf(summary.comparison);
  const details = useReviewDetailsPlace(useId());
  return (
    <>
      <div className="intent-story-meta">
        {story.completed && <span className="intent-story-done">Done</span>}
        <span className="record-identity">{story.identity}</span>
        <ComparisonSummary summary={summary} details={details} />
      </div>
      <h2
        className="intent-story-title"
        {...intentStoryHeadingMarks(source, story.identity)}
      >
        {story.title}
      </h2>
      <IntentComparisonBar
        summary={summary}
        compare={compare}
        details={details}
        leading={
          <>
            {filesToggle}
            {compare !== undefined && <IntentStoryCompare compare={compare} />}
          </>
        }
      />
    </>
  );
}

export function IntentHeader({
  summary,
  source,
  browserRevision,
  filesToggle,
  projectEntry,
  reviewFeedbackId,
}: {
  readonly summary: StorySummary | undefined;
  readonly source: string;
  readonly browserRevision: string | undefined;
  // A story's files toggle, which leads its comparison bar.
  readonly filesToggle?: ReactNode;
  // Project Intent's entry beside its test browser revision.
  readonly projectEntry?: ReactNode;
  readonly reviewFeedbackId?: string | undefined;
}) {
  return (
    <section
      className="intent-header"
      aria-label={summary === undefined ? "Project Intent" : "Selected story"}
      data-state={summary?.comparison.state}
      id={reviewFeedbackId}
      tabIndex={reviewFeedbackId === undefined ? undefined : -1}
    >
      {summary === undefined ? (
        <>
          <p className="intent-story-crumb">Project Intent</p>
          <h2 className="intent-story-title">No story selected</h2>
          <div className="intent-project-line">
            {browserRevision !== undefined && (
              <p
                className="intent-browser-revision"
                aria-label="Test browser revision"
              >
                Test browser at{" "}
                <code title={browserRevision}>
                  {shortRevision(browserRevision)}
                </code>
              </p>
            )}
            {projectEntry}
          </div>
        </>
      ) : (
        <SelectedStoryHeading
          key={summary.story.identity}
          summary={summary}
          source={source}
          filesToggle={filesToggle}
        />
      )}
    </section>
  );
}
