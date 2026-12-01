import type { PublishedSource } from "../src/publishedSource.ts";
import {
  failedSyncExplanation,
  objectIdSchema,
  type StoryReview,
} from "../src/storyReviewContract.ts";
import { isSafeBranchName } from "../src/authenticatedReadRules.ts";
import { gitProblem, runGit } from "./gitRunner.ts";
import { rememberedByKey } from "./rememberedByKey.ts";
import { publishedStoryHistory } from "./publishedStoryHistory.ts";
import { agentProfileDirectoryOf } from "./recordsBesideBacklog.ts";
import { publishedStoryEvidence } from "./storyPublishedEvidence.ts";
import { publishedStoryComparison } from "./storyReviewPublished.ts";
import { reviewRepositoryPath, withSyncFailure } from "./reviewRepository.ts";
import { takenPin, type TakenOpen } from "./storyReviewTakenPin.ts";
import {
  takenClaimAndTip,
  takenStoryClaim,
  uncoveredTipExplanation,
} from "./takenStoryEndpoints.ts";

type PublishedTakenReview = Extract<
  StoryReview,
  { kind: "published-taken" | "unavailable" }
>;

const unavailable = (explanation: string): PublishedTakenReview => ({
  kind: "unavailable",
  explanation,
});

// Comparisons already built at an observed pin: the named head, the
// confirmed trunk that fixes the claim and the covered branch head. A file
// read reuses the comparison its open built instead of rebuilding it.
const builtComparisons = rememberedByKey<PublishedTakenReview>(32);

// An open asks the project's shared origin check for the trunk, reads the
// claim there, and asks again with the story branch required: one check
// covers both when the Board already watches that branch. The claim and its
// tip are resolved at one answering snapshot by the rule CI comparison
// shares (`./takenStoryEndpoints.ts`).
export async function publishedTakenReview(
  source: PublishedSource,
  identity: string,
  signal: AbortSignal,
  read: TakenOpen | { readonly head: string },
): Promise<PublishedTakenReview> {
  try {
    const opening = "refresh" in read ? read : undefined;
    const namedHead = "head" in read ? read.head : undefined;
    const directory = reviewRepositoryPath(source);
    const call = { cwd: directory, signal, maxBuffer: 64 * 1024 * 1024 };
    const first = await takenPin(source, signal, opening);
    if ("kind" in first) return first;
    const git = async (...args: string[]) =>
      (await runGit(args, call)).stdout.trim();
    // A check that already covered the branch answers it; otherwise an
    // open with no failed check asks the next with the branch required.
    const answer = await takenClaimAndTip(
      first,
      (trunk) => takenStoryClaim(source, identity, call, trunk),
      opening !== undefined && first.syncFailure === undefined
        ? (branch) => takenPin(source, signal, opening, [branch])
        : undefined,
    );
    if ("kind" in answer) return answer;
    const { claim: taken, tip } = answer;
    const { syncFailure } = answer.pin;
    if (taken.kind === "absent")
      return unavailable(
        "Origin does not record an execution claim for this Taken story.",
      );
    if (taken.kind === "unavailable") return taken;
    const { mode, branch, trunk, claim, storyStart, agent } = taken.facts;
    const target = mode === "trunk" ? source.ref : branch;
    if (target === undefined)
      return unavailable("The Taken story does not record a published branch.");
    if (!isSafeBranchName(target))
      return unavailable("The recorded branch name is not usable.");
    if (tip === undefined && syncFailure !== undefined)
      return unavailable(failedSyncExplanation(syncFailure));
    if (tip === null || tip === undefined)
      return unavailable(uncoveredTipExplanation(target, tip));
    const comparisonKey = (head: string) =>
      [directory, source.backlogPath, identity, head, trunk, tip].join("\n");
    if (namedHead !== undefined) {
      const built = builtComparisons.get(comparisonKey(namedHead));
      if (built !== undefined) return built;
    }

    const history = publishedStoryHistory(call);
    if (namedHead !== undefined) {
      if (!objectIdSchema.safeParse(namedHead).success)
        return unavailable(
          "The published comparison names an invalid revision.",
        );
      if (!(await history.isAncestor(namedHead, tip)))
        return unavailable(
          mode === "trunk"
            ? "The named comparison is not contained in published trunk."
            : "The named comparison is not contained in the published story branch.",
        );
    }
    const head = namedHead ?? tip;
    if (!(await history.isAncestor(claim, head)))
      return unavailable(
        "The published target does not contain the story's recorded Take.",
      );
    const published = await publishedStoryEvidence(
      { identity, profileDirectory: agentProfileDirectoryOf(source) },
      head,
      history,
      agent,
    );
    const includesTrunk =
      mode === "story-branch" &&
      (await git("merge-base", head, trunk)) !== claim;
    const compared = await publishedStoryComparison(
      {
        storyStart,
        commits: published.commits,
        owningMerges: new Set(published.merges),
        history,
      },
      head,
      includesTrunk ? storyStart : undefined,
      call,
    );
    if ("explanation" in compared) return unavailable(compared.explanation);
    const review: PublishedTakenReview = {
      kind: "published-taken",
      mode,
      agent,
      head,
      remote: "origin",
      target,
      ...compared,
      ...withSyncFailure(syncFailure),
    };
    builtComparisons.replace(comparisonKey(head), review);
    return review;
  } catch (error) {
    if (signal.aborted) throw error;
    return unavailable(
      `Published Taken story changes could not be read: ${gitProblem(error)}`,
    );
  }
}
