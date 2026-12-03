// A recovered session's comparison, opened from Session history
// (`./SessionHistory.tsx`): its published facts with the story it recorded,
// if any, as metadata, its recorded range choices, its changed files and the
// selected file's diff. Every read names only the recovered scope — the
// project, the UUID and the pin the history answered (`./storyReviewRead.ts`).
// A linked and a standalone record open the same way.
import { useState } from "react";
import { FileTree } from "./StoryReviewFileTree.tsx";
import { ComparisonChoices } from "./StoryReviewComparison.tsx";
import { PublishedSessionContext } from "./StoryReviewPublishedSessionContext.tsx";
import {
  PublishedSessionFacts,
  publishedSessionName,
} from "./PublishedSessionFacts.tsx";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import {
  publishedRangeKeys,
  publishedRangeWords,
} from "./publishedSessionRanges.ts";
import { reviewFileTree } from "./reviewFileTree.ts";
import { SessionHistoryFileDiff } from "./SessionHistoryFileDiff.tsx";
import { changedFiles, reviewedFileWords } from "./StoryReviewFileRow.tsx";
import {
  historicalSessionReviewQuery,
  type HistoricalSessionScope,
} from "./storyReviewRead.ts";
import { useReviewRead } from "./useReviewRead.ts";

const noFolders = { selectedPath: "", onSelect: () => undefined };

export function SessionHistoryComparison({
  scope,
  session,
}: {
  readonly scope: HistoricalSessionScope;
  readonly session: PublishedSessionRecord;
}) {
  const [run, setRun] = useState<string | undefined>(undefined);
  const [path, setPath] = useState("");
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const toggle = (folder: string) => {
    const next = new Set(collapsed);
    if (!next.delete(folder)) next.add(folder);
    setCollapsed(next);
  };
  const read = useReviewRead(
    "review",
    historicalSessionReviewQuery({
      ...scope,
      ...(run === undefined ? {} : { run }),
    }),
  );
  const review =
    read.answer?.kind === "published-session" && !read.reading
      ? read.answer
      : undefined;
  const ranges = review?.ranges ?? 1;
  const file = review?.files.find((changed) => changed.path === path);
  return (
    <article
      className="session-history-comparison"
      aria-label={publishedSessionName(session)}
    >
      <PublishedSessionFacts session={session} namesStory />
      {ranges > 1 && (
        <ComparisonChoices
          label="Published ranges"
          choices={publishedRangeKeys(ranges).map((key) => ({
            key,
            label: publishedRangeWords(Number(key) + 1, ranges),
          }))}
          shown={run ?? review?.selectedRun}
          onChoose={(key) => {
            setRun(key);
            setPath("");
          }}
        />
      )}
      <div role="status">
        {read.reading && <p>Reading the session&apos;s changes…</p>}
        {read.problem !== undefined && <p>{read.problem}</p>}
        {read.answer !== undefined &&
          !read.reading &&
          "explanation" in read.answer && <p>{read.answer.explanation}</p>}
      </div>
      {review !== undefined && (
        <>
          <PublishedSessionContext review={review} />
          <FileTree
            nodes={reviewFileTree(review.files)}
            selectedPath={path}
            onSelect={setPath}
            collapsed={collapsed}
            onToggle={toggle}
            idPrefix={`history-${session.sessionId}`}
            label={changedFiles(review.files.length)}
            renderFile={({ file: changed, selected, onSelect }) => (
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  onSelect(changed.path);
                }}
              >
                {reviewedFileWords(changed)}
              </button>
            )}
            fileCountWords={(count) => changedFiles(count)}
            folderSelection={noFolders}
          />
          {file !== undefined && (
            <SessionHistoryFileDiff
              key={`${review.tree}:${file.path}`}
              scope={scope}
              baseline={review.baseline}
              tree={review.tree}
              file={file}
            />
          )}
        </>
      )}
    </article>
  );
}
