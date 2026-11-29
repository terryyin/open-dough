// Completed comparisons this server process already derived, kept at their
// immutable inputs: the Review repository, the confirmed published commit,
// the completion commit, the story and its source's configuration. A later
// confirmation or a rewritten origin names another published commit, so it
// derives anew. Only a published comparison is kept, newest last, at most
// 64; a refusal, a failure or an aborted read is derived each time.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { StoryReview } from "../src/storyReviewContract.ts";
import { isFullObjectId } from "./publishedStoryHistory.ts";
import { rememberedByKey } from "./rememberedByKey.ts";

type PublishedReview = Extract<StoryReview, { kind: "published" }>;

const kept = rememberedByKey<PublishedReview>(64);

export type CompletionInputs = {
  readonly source: PublishedSource;
  readonly identity: string;
  readonly repository: string;
  readonly published: string;
};

// A named completion answers from what an open or an earlier read derived at
// the same inputs; any read keeps what it derives for later named reads.
export async function rememberedCompletion(
  { source, identity, repository, published }: CompletionInputs,
  namedCompletion: string | undefined,
  derive: () => Promise<StoryReview | undefined>,
): Promise<StoryReview | undefined> {
  if (!isFullObjectId(published)) return derive();
  const key = (completion: string) =>
    JSON.stringify([repository, published, completion, identity, source]);
  const known =
    namedCompletion === undefined ? undefined : kept.get(key(namedCompletion));
  if (known !== undefined) {
    kept.replace(key(known.completion), known);
    return known;
  }
  const review = await derive();
  if (review?.kind === "published" && review.syncFailure === undefined)
    kept.replace(key(review.completion), review);
  return review;
}
