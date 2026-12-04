// A recovered session's selected file: its heading and its diff with both
// texts, read through the review's file reads with the historical scope
// (`./reviewedFileRead.ts`) and rendered as every review diff is
// (`./StyledFileDiff.tsx`). A recovered session offers no notes or Follow up.
import { useRef } from "react";
import {
  historicalSessionFileQuery,
  type HistoricalSessionFileRead,
} from "./reviewedFileRead.ts";
import { reviewedFilePaths } from "./reviewedFileContext.ts";
import type { ReviewedFile } from "./storyReviewContract.ts";
import type { HistoricalSessionScope } from "./storyReviewRead.ts";
import { ReviewedFileName } from "./StoryReviewFileHeader.tsx";
import { StyledFileDiff } from "./StyledFileDiff.tsx";
import { useReviewedFileReads } from "./useReviewedFileReads.tsx";

export function SessionHistoryFileDiff({
  scope,
  baseline,
  tree,
  file,
}: {
  readonly scope: HistoricalSessionScope;
  readonly baseline: string;
  readonly tree: string;
  readonly file: ReviewedFile;
}) {
  const readingArea = useRef<HTMLDivElement>(null);
  const read: HistoricalSessionFileRead = {
    ...scope,
    baseline: file.includesTrunkFrom ?? baseline,
    tree,
    ...reviewedFilePaths(file),
  };
  const { diff, status, text, textProblem, ...texts } = useReviewedFileReads(
    historicalSessionFileQuery(read),
  );
  return (
    <div className="intent-story-diff" ref={readingArea}>
      <div className="story-review-diff-heading">
        <h3>
          <ReviewedFileName file={file} />
        </h3>
      </div>
      {status}
      {diff !== undefined && (
        <StyledFileDiff
          path={file.path}
          printed={diff.printed}
          {...(text === undefined ? {} : { text })}
          {...(textProblem === undefined ? {} : { textProblem })}
          readingArea={readingArea}
          contextReading={texts.contextReading}
          onRetryText={texts.retryText}
        />
      )}
    </div>
  );
}
