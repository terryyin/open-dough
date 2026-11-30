// Reads the feedback watch list from local Git after a fresh, recorded
// confirmation of the project's trunk.
import {
  feedbackWatchListPath,
  readFeedbackReview,
  type FeedbackReview,
} from "../src/feedbackReview.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { isMissingPinnedRecord } from "./localPinnedRecords.ts";
import { demandVerifiedTrunk, verifiedTrunk } from "./performedRefRead.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";

// The watch list's review at a project's current revision, `unread` when a
// read failed.
export type ReviewRead = (
  source: PublishedSource,
  signal: AbortSignal,
) => Promise<FeedbackReview | { readonly kind: "unread" }>;

export function publishedReview({
  trunks,
  pinned,
}: Pick<ProjectRefresh, "trunks" | "pinned">): ReviewRead {
  return async (source, signal) => {
    try {
      const { trunk } = await demandVerifiedTrunk(
        trunks,
        pinned,
        source,
        signal,
        { fresh: true },
      );
      const { revision, unrecorded } = verifiedTrunk(trunk);
      if (unrecorded) return { kind: "unread" };
      const read = pinned.reader(source, revision, signal, {
        requireReadable: true,
      });
      const text = await read(feedbackWatchListPath);
      return readFeedbackReview(text);
    } catch (error) {
      return isMissingPinnedRecord(error)
        ? { kind: "absent" }
        : { kind: "unread" };
    }
  };
}
