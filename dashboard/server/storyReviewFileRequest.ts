// The file diff and file text reads' adapter: the query's exact shape becomes
// one typed read. Refusals of that shape answer here; the kept records and
// repository decide the rest in the handlers (`./storyReviewFileResponse.ts`).
import { z } from "zod";
import type {
  HistoricalSessionFileRead,
  PublishedSessionFileRead,
  ReviewedFileRead,
} from "../src/reviewedFileRead.ts";
import type { ReviewedStorySubject } from "../src/reviewedWorkSubject.ts";
import {
  objectIdSchema,
  reviewedPathSchema,
} from "../src/storyReviewContract.ts";
import { RefusedRequest } from "./localOrigin.ts";
import {
  queriedPublishedSessionSubject,
  queriedStorySubject,
  queriedSubjectKeys,
} from "./reviewedWorkSubjectAdmission.ts";
import { requireExactQuery } from "./sessionAdmission.ts";
import { historicalSessionScope } from "./storyReviewRequest.ts";

export interface AdmittedReviewedFileRead {
  readonly kind: "story-review-file" | "story-review-file-text";
  readonly read:
    | (ReviewedFileRead & { readonly subject: ReviewedStorySubject })
    | PublishedSessionFileRead
    | HistoricalSessionFileRead;
}

const reviewedFileQuerySchema = z.object({
  baseline: objectIdSchema,
  tree: objectIdSchema,
  path: reviewedPathSchema,
  oldPath: reviewedPathSchema.optional(),
});

// The file within one pair, parsed from the query's file parameters.
function pairFile(url: URL, label: "file diff" | "file text") {
  const query = reviewedFileQuerySchema.safeParse(
    Object.fromEntries(url.searchParams),
  );
  if (!query.success)
    throw new RefusedRequest(
      400,
      `The ${label} names a malformed object or path.`,
    );
  const { baseline, tree, path, oldPath } = query.data;
  return {
    baseline,
    tree,
    path,
    ...(oldPath === undefined ? {} : { oldPath }),
  };
}

// A recovered session's file read names only the history's scope and the
// file; any other scope is refused by the exact query.
function historicalSessionFileRead(
  url: URL,
  label: "file diff" | "file text",
): HistoricalSessionFileRead {
  requireExactQuery(
    url,
    [
      "source",
      "recovered",
      "pin",
      "baseline",
      "tree",
      "path",
      ...(url.searchParams.has("oldPath") ? ["oldPath"] : []),
    ],
    label,
  );
  return {
    ...historicalSessionScope(url.searchParams),
    ...pairFile(url, label),
  };
}

function reviewedFileRead(
  url: URL,
  label: "file diff" | "file text",
):
  | (ReviewedFileRead & { readonly subject: ReviewedStorySubject })
  | PublishedSessionFileRead
  | HistoricalSessionFileRead {
  if (url.searchParams.has("recovered"))
    return historicalSessionFileRead(url, label);
  const published = url.searchParams.has("published");
  const reference = url.searchParams.get("reference");
  const completion = url.searchParams.get("completion");
  const publishedHead = url.searchParams.get("publishedHead");
  requireExactQuery(
    url,
    [
      ...queriedSubjectKeys(url),
      "baseline",
      "tree",
      "path",
      ...(reference === null ? [] : ["reference"]),
      ...(completion === null ? [] : ["completion"]),
      ...(publishedHead === null ? [] : ["publishedHead"]),
      ...(url.searchParams.has("oldPath") ? ["oldPath"] : []),
    ],
    label,
  );
  const file = pairFile(url, label);
  if (
    publishedHead !== null &&
    (published ||
      reference !== null ||
      completion !== null ||
      !objectIdSchema.safeParse(publishedHead).success)
  )
    throw new RefusedRequest(400, "The published branch head is malformed.");
  // A published session names its pair alone, never a run or completion.
  if (published) {
    if (reference !== null || completion !== null)
      throw new RefusedRequest(400, `The ${label} request is malformed.`);
    return { subject: queriedPublishedSessionSubject(url), ...file };
  }
  if (
    completion !== null &&
    (!objectIdSchema.safeParse(completion).success || reference !== null)
  )
    throw new RefusedRequest(
      400,
      "The published comparison identity is malformed.",
    );
  if (completion === null && reference === null && publishedHead === null)
    throw new RefusedRequest(
      400,
      `The ${label} must name a published comparison.`,
    );
  return {
    subject: queriedStorySubject(url),
    ...(reference === null ? {} : { reference }),
    ...(completion === null ? {} : { completion }),
    ...(publishedHead === null ? {} : { publishedHead }),
    ...file,
  };
}

export function fileDiffRequest(url: URL): AdmittedReviewedFileRead {
  return {
    kind: "story-review-file",
    read: reviewedFileRead(url, "file diff"),
  };
}

export function fileTextRequest(url: URL): AdmittedReviewedFileRead {
  return {
    kind: "story-review-file-text",
    read: reviewedFileRead(url, "file text"),
  };
}
