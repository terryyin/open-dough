// Reads the selected file's diff and both texts from the story review's two
// trees (`./storyReviewContract.ts`). An unavailable answer can be retried.
// StyledFileDiff renders the lines and opens their menus. This component
// handles story notes and opens the Start session dialog for line Follow up.

import { useDiffStoryNote } from "./StoryDiffNote.tsx";
import { useState, type RefObject } from "react";
import type { DiffLineSide } from "./DiffLineNumber.tsx";
import {
  reviewedFollowUpFile,
  useReviewedStoryFollowUp,
  StoryLineFollowUp,
} from "./StoryAnchoredFollowUp.tsx";
import { StyledFileDiff } from "./StyledFileDiff.tsx";
import type { ReviewedFile } from "./storyReviewContract.ts";
import { reviewedFileQuery, type ReviewedWork } from "./reviewedFileRead.ts";
import { useReviewedFileReads } from "./useReviewedFileReads.tsx";
import { reviewedFilePaths } from "./reviewedFileContext.ts";

function reviewFileQuery(
  reviewed: ReviewedWork,
  from: string,
  tree: string,
  file: ReviewedFile,
) {
  return reviewedFileQuery({
    ...reviewed,
    baseline: from,
    tree,
    ...reviewedFilePaths(file),
  });
}

// The selected file's diff from its *from* tree in the comparison shown to
// the snapshot's tree.
export function FileDiff({
  reviewed,
  from,
  tree,
  file,
  syntaxHint,
  readingArea,
}: {
  readonly reviewed: ReviewedWork;
  readonly from: string;
  readonly tree: string;
  readonly file: ReviewedFile;
  // Intent `syntax` hint when the path names no grammar (`./diffLineTokens.ts`).
  readonly syntaxHint?: string;
  readonly readingArea: RefObject<HTMLElement | null>;
}) {
  const note = useDiffStoryNote(reviewed, from, tree, file);
  const query = reviewFileQuery(reviewed, from, tree, file);
  const { diff, status, text, textProblem, ...texts } =
    useReviewedFileReads(query);
  const [lineFollow, setLineFollow] = useState<{
    readonly line: number;
    readonly side: DiffLineSide;
    readonly opening: number;
  }>();
  const done = useReviewedStoryFollowUp(reviewed);
  const canLineFollow =
    done !== undefined &&
    reviewedFollowUpFile(reviewed, from, tree, file) !== undefined;

  return (
    <>
      {status}
      {diff !== undefined && (
        <StyledFileDiff
          path={file.path}
          printed={diff.printed}
          {...(text === undefined ? {} : { text })}
          {...(syntaxHint === undefined ? {} : { syntaxHint })}
          {...(textProblem === undefined ? {} : { textProblem })}
          readingArea={readingArea}
          contextReading={texts.contextReading}
          onRetryText={texts.retryText}
          {...(note.available
            ? {
                onLineAddNote: (
                  side: DiffLineSide,
                  number: number,
                  text: string,
                ) => {
                  note.open({ side, number, text });
                },
              }
            : {})}
          {...(canLineFollow
            ? {
                onLineFollowUp: (side: DiffLineSide, line: number) => {
                  setLineFollow((previous) => ({
                    line,
                    side,
                    opening: (previous?.opening ?? 0) + 1,
                  }));
                },
              }
            : {})}
        />
      )}
      {note.content}
      {lineFollow !== undefined && (
        <StoryLineFollowUp
          key={lineFollow.opening}
          reviewed={reviewed}
          from={from}
          tree={tree}
          file={file}
          line={lineFollow.line}
          side={lineFollow.side}
          onClosed={() => {
            setLineFollow(undefined);
          }}
        />
      )}
    </>
  );
}
