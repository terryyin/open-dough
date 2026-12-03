// One file diff or file text read: the reviewed subject, the historical
// comparison it names when any, and the file within its pair. The page builds
// its file queries from this shape and the boundary parses them back into it.
// Published session files name the owning story and the exact range.
import {
  reviewedWorkQuery,
  type ReviewedPublishedSessionSubject,
  type ReviewedWorkSubject,
} from "./reviewedWorkSubject.ts";
import {
  historicalSessionReviewQuery,
  type HistoricalSessionScope,
} from "./storyReviewRead.ts";

// The reviewed work a file read names: a story or ad hoc session, with the
// retained pair a historical comparison names.
export interface ReviewedWork {
  readonly subject: ReviewedWorkSubject;
  // A landed run's launch reference.
  readonly reference?: string;
  // A story's Published completion.
  readonly completion?: string;
  // A Taken story branch head pinned by its published comparison.
  readonly publishedHead?: string;
}

// One file within a retained pair: the trees the comparison reads between.
export interface ReviewedPairFile {
  // The tree the comparison reads from.
  readonly baseline: string;
  readonly tree: string;
  readonly path: string;
  // The path the file had at the baseline, for a rename.
  readonly oldPath?: string;
}

export interface ReviewedFileRead extends ReviewedWork, ReviewedPairFile {}

// A published session's file read: its subject and one recorded pair's file.
export interface PublishedSessionFileRead extends ReviewedPairFile {
  readonly subject: ReviewedPublishedSessionSubject;
}

// A recovered session's file read: one recorded pair's file. The recovered
// record alone authorizes the pair.
export interface HistoricalSessionFileRead
  extends HistoricalSessionScope, ReviewedPairFile {}

// The file within its pair, as every file query names it.
const pairFileQuery = ({
  baseline,
  tree,
  path,
  oldPath,
}: ReviewedPairFile): Record<string, string> => ({
  baseline,
  tree,
  path,
  ...(oldPath === undefined ? {} : { oldPath }),
});

export function reviewedFileQuery(
  read: ReviewedFileRead,
): Record<string, string> {
  return {
    ...reviewedWorkQuery(read.subject),
    ...(read.reference === undefined ? {} : { reference: read.reference }),
    ...(read.completion === undefined ? {} : { completion: read.completion }),
    ...(read.publishedHead === undefined
      ? {}
      : { publishedHead: read.publishedHead }),
    ...pairFileQuery(read),
  };
}

// A recovered file's query: the recovered scope and the file's recorded pair.
export function historicalSessionFileQuery(
  read: HistoricalSessionFileRead,
): Record<string, string> {
  return {
    ...historicalSessionReviewQuery(read),
    ...pairFileQuery(read),
  };
}
