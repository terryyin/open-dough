// A completed story's immutable comparison comes from published done/profile
// history in its configured project, independently of local dashboard launches.
// Endpoint facts name the completion; attribution of commits, merge edits
// and merge conflicts stays here.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { StoryReview } from "../src/storyReviewContract.ts";
import { runGit, gitProblem, type GitCall } from "./gitRunner.ts";
import {
  publishedStoryAttribution,
  type PublishedStoryCommitEvidence,
} from "./storyCompletedCommits.ts";
import {
  publishedStoryEndpoints,
  type PublishedTarget,
} from "./storyPublishedEndpoints.ts";
import { rememberedCompletion } from "./storyReviewCompletionMemo.ts";
import {
  type ReviewSyncDeadline,
  ReviewSyncFailed,
  withSyncFailure,
} from "./reviewRepository.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  lastConfirmedTrunk,
  openedConfirmedTrunk,
} from "./storyReviewConfirmedTrunk.ts";
import { recordedLandingChoices } from "./storyReviewPublishedLanding.ts";
import { trunkLess } from "./storyPublishedCommits.ts";
import { compareOriginalTrees, listedFrom } from "./storyReviewComparison.ts";

// An open confirms the published trunk through the project refresh within
// its deadline; a named completion (a file or follow-up read) reads what the
// last confirmation left.
type PublishedStoryRead =
  | {
      readonly syncDeadline: ReviewSyncDeadline;
      readonly refresh: ProjectRefresh;
    }
  | { readonly completion: string };

const unavailableReview = (explanation: string): StoryReview => ({
  kind: "unavailable",
  explanation,
});

export async function publishedStoryReview(
  source: PublishedSource,
  identity: string,
  signal: AbortSignal,
  read: PublishedStoryRead,
): Promise<StoryReview | undefined> {
  try {
    // A named completion admits a file or follow-up after an open has
    // synced: the endpoints refuse a completion beyond the synced target.
    const namedCompletion = "completion" in read ? read.completion : undefined;
    const { syncFailure, ...target } =
      "syncDeadline" in read
        ? await openedConfirmedTrunk(
            source,
            signal,
            read.refresh,
            read.syncDeadline,
          )
        : await lastConfirmedTrunk(source);
    const review = await rememberedCompletion(
      { source, identity, ...target },
      namedCompletion,
      () =>
        derivedCompletion(source, identity, target, signal, namedCompletion),
    );
    if (review?.kind !== "published") return review;
    // An open lists recorded landing choices at the trunk it confirmed.
    const runs =
      namedCompletion === undefined
        ? await recordedLandingChoices(
            source,
            identity,
            review.landingRevision,
            target,
            signal,
          )
        : [];
    return {
      ...review,
      ...(runs.length === 0 ? {} : { runs }),
      ...withSyncFailure(syncFailure),
    };
  } catch (error) {
    if (error instanceof ReviewSyncFailed)
      return unavailableReview(error.message);
    return unavailableReview(
      `Published completion history could not be read: ${gitProblem(error)}`,
    );
  }
}

// The comparison at the confirmed target, without the open's sync notice.
async function derivedCompletion(
  source: PublishedSource,
  identity: string,
  target: PublishedTarget,
  signal: AbortSignal,
  namedCompletion: string | undefined,
): Promise<StoryReview | undefined> {
  const directory = target.repository;
  const endpoints = await publishedStoryEndpoints(
    source,
    target,
    identity,
    signal,
    namedCompletion,
  );
  if (endpoints.kind === "absent") return undefined;
  if (endpoints.kind === "unavailable")
    return unavailableReview(endpoints.explanation);
  const { facts, claim } = endpoints;
  const call: GitCall = {
    cwd: directory,
    signal,
    maxBuffer: 64 * 1024 * 1024,
  };
  const compared = await publishedStoryComparison(
    claim,
    facts.completion,
    facts.mode === "story-branch" ? facts.storyStart : undefined,
    call,
  );
  if ("explanation" in compared) return unavailableReview(compared.explanation);
  return {
    kind: "published",
    completion: facts.completion,
    ...(facts.mode === "trunk"
      ? { landingRevision: facts.completion }
      : facts.landing === undefined
        ? {}
        : { landingRevision: facts.landing.merge }),
    completedAt: facts.completedAt,
    agent: facts.agent,
    remote: "origin",
    target: source.ref,
    ...compared,
  };
}

// The head and the story-owned commits yield the same comparison for live and
// completed published reviews. Owning merge conflicts keep their literal base.
export async function publishedStoryComparison(
  evidence: PublishedStoryCommitEvidence,
  head: string,
  mergedFrom: string | undefined,
  call: GitCall,
) {
  const attributed = await publishedStoryAttribution(evidence, head, call);
  if ("explanation" in attributed) return attributed;
  const less = await trunkLess(attributed.commits, head, call);
  if (less === undefined)
    return {
      explanation:
        "This machine's Git cannot separate this story's published changes from other work.",
    };
  const tree = (
    await runGit(["rev-parse", `${head}^{tree}`], call)
  ).stdout.trim();
  const mixed = new Map([...less.inseparable, ...attributed.resolutions]);
  const withMerged =
    mergedFrom === undefined
      ? undefined
      : await compareOriginalTrees(mergedFrom, tree, call);
  return {
    baseline: less.tree,
    tree,
    files: await listedFrom(less.tree, tree, mixed, less.tree, call),
    ...(withMerged === undefined ? {} : { withMerged }),
  };
}
