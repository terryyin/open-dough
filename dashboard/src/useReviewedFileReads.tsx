// A reviewed file's diff and, once it answers, both texts, read from the
// review's file endpoints for one file query: a story's
// (`./StoryReviewFileDiff.tsx`) or a recovered session's
// (`./SessionHistoryFileDiff.tsx`). The diff and texts between two trees are
// fixed by their query, so each is asked once per page. `status` tells the
// diff read's progress, problem or unavailable explanation.
import { useState } from "react";
import type {
  ReviewedFileDiff,
  ReviewedFileText,
} from "./storyReviewContract.ts";
import type { ReviewQuery } from "./reviewSource.ts";
import { useReviewRead } from "./useReviewRead.ts";

const diffFixed = (answer: ReviewedFileDiff) => answer.kind === "diff";
const textFixed = (answer: ReviewedFileText) => answer.kind === "text";

export function useReviewedFileReads(query: ReviewQuery) {
  const { answer, problem, reading } = useReviewRead("fileDiff", query, {
    fixed: diffFixed,
  });
  const [textRound, setTextRound] = useState(0);
  const textRead = useReviewRead("fileText", query, {
    round: textRound,
    enabled: answer?.kind === "diff",
    fixed: textFixed,
  });
  const text = textRead.answer?.kind === "text" ? textRead.answer : undefined;
  const textProblem =
    textRead.problem ??
    (textRead.answer?.kind === "unavailable"
      ? textRead.answer.explanation
      : undefined);
  return {
    diff: answer?.kind === "diff" ? answer : undefined,
    status: (
      <div role="status">
        {reading && <p>Reading the file&apos;s diff…</p>}
        {problem !== undefined && (
          <p>The file&apos;s diff could not be read: {problem}</p>
        )}
        {answer?.kind === "unavailable" && <p>{answer.explanation}</p>}
      </div>
    ),
    text,
    textProblem,
    contextReading: textRead.reading,
    retryText: () => {
      setTextRound((round) => round + 1);
    },
  };
}
