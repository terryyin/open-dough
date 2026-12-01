// A comparison read's endpoints (`./storyCiComparisonSource.ts`), all
// resolved in Review at one answering snapshot of the project's shared
// origin check (`./verifiedBranchHistory.ts`). Done evidence takes
// precedence; otherwise the Taken claim gives the story-start bound, and its
// provisional tip is the verified trunk in Trunk Mode or the recorded
// branch's covered head. A branch the first snapshot did not cover is asked
// of the same refresh with the branch required, within what remains of the
// read's wait. When that check answers at another trunk, Done evidence and
// the claim are read again there, so a claim parent never pairs with a
// branch head from another snapshot (`./takenStoryEndpoints.ts`).
import { isSafeBranchName } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { gitProblem } from "./gitRunner.ts";
import { localRecordGitCall } from "./localPinnedRecords.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  publishedStoryEndpoints,
  type PublishedStoryEndpointFacts,
} from "./storyPublishedEndpoints.ts";
import {
  takenClaimAndTip,
  takenStoryClaim,
  type TakenClaimRead,
  type TakenStoryEndpoints,
  uncoveredTipExplanation,
} from "./takenStoryEndpoints.ts";
import { verifiedSnapshot } from "./verifiedBranchHistory.ts";

type ReviewCall = ReturnType<typeof localRecordGitCall>;
// Done facts carry the verified trunk they were read at, the ceiling for
// later trunk builds.
export type DoneComparisonEndpoints =
  | {
      readonly kind: "facts";
      readonly facts: PublishedStoryEndpointFacts;
      readonly trunk: string;
    }
  | { readonly kind: "unavailable"; readonly explanation: string };

// The phase whose endpoints answer.
export type ComparisonEndpoints =
  | { readonly phase: "done"; readonly endpoints: DoneComparisonEndpoints }
  | { readonly phase: "taken"; readonly endpoints: TakenStoryEndpoints };

const unavailable = (explanation: string) =>
  ({ kind: "unavailable", explanation }) as const;

export async function comparisonEndpoints(
  source: PublishedSource,
  identity: string,
  refresh: Pick<ProjectRefresh, "pinned" | "trunks">,
  review: ReviewCall,
  deadline: number,
): Promise<ComparisonEndpoints> {
  const { signal } = review;
  const snapshot = await verifiedSnapshot(source, refresh, signal);
  if (snapshot === undefined)
    return {
      phase: "done",
      endpoints: unavailable(
        `The published head of ${source.ref} could not be verified.`,
      ),
    };
  const answer = await takenClaimAndTip(
    snapshot,
    (trunk) => endpointsAt(source, identity, review, trunk),
    (branch) =>
      verifiedSnapshot(source, refresh, signal, {
        required: [branch],
        waitMs: Math.max(0, deadline - Date.now()),
      }),
  );
  if ("phase" in answer) return answer;
  return {
    phase: "taken",
    endpoints: takenEndpoints(answer.claim, answer.tip, source.ref),
  };
}

// Done evidence at `trunk`, or the Taken claim there when none is recorded.
async function endpointsAt(
  source: PublishedSource,
  identity: string,
  review: ReviewCall,
  trunk: string,
): Promise<Extract<ComparisonEndpoints, { phase: "done" }> | TakenClaimRead> {
  const done = await publishedStoryEndpoints(
    source,
    { repository: review.cwd, published: trunk },
    identity,
    review.signal,
  );
  if (done.kind === "unavailable") return { phase: "done", endpoints: done };
  if (done.kind === "facts")
    return { phase: "done", endpoints: { ...done, trunk } };
  try {
    return await takenStoryClaim(source, identity, review, trunk);
  } catch (error) {
    if (review.signal.aborted) throw error;
    return unavailable(
      `Taken story comparison endpoints could not be read: ${gitProblem(error)}`,
    );
  }
}

// The claim's endpoints with the provisional tip of the snapshot that
// answered it.
function takenEndpoints(
  claim: TakenClaimRead,
  tip: string | null | undefined,
  ref: string,
): TakenStoryEndpoints {
  if (claim.kind !== "claim") return claim;
  const { identity, mode, storyStart, agent, branch } = claim.facts;
  const facts = { identity, mode, storyStart, agent };
  if (mode === "story-branch" && (branch === undefined || branch === ""))
    return unavailable(
      "The Taken story's live agent profile records Story Branch Mode without a branch name.",
    );
  if (branch !== undefined && !isSafeBranchName(branch))
    return unavailable("The recorded branch name is not usable.");
  if (tip === null || tip === undefined)
    return unavailable(uncoveredTipExplanation(branch ?? ref, tip));
  return {
    kind: "facts",
    facts: {
      ...facts,
      liveTip: tip,
      ...(branch === undefined ? {} : { branch }),
    },
  };
}
