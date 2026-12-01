// A comparison read's endpoints (`./storyCiComparisonSource.ts`), all
// resolved in Review at one answering snapshot of the project's shared
// origin check (`./verifiedBranchHistory.ts`). Done evidence takes
// precedence; otherwise the Taken claim gives the story-start bound, and its
// provisional tip is the verified trunk in Trunk Mode or the recorded
// branch's covered head. A branch the first snapshot did not cover is asked
// of the same refresh with the branch required, within what remains of the
// read's wait. When that check answers at another trunk, Done evidence and
// the claim are read again there, so a claim parent never pairs with a
// branch head from another snapshot.
import { isSafeBranchName } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { gitProblem } from "./gitRunner.ts";
import { localRecordGitCall } from "./localPinnedRecords.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { publishedStoryEndpoints } from "./storyPublishedEndpoints.ts";
import {
  claimedStoryBranch,
  takenStoryClaim,
  type TakenClaimRead,
  type TakenStoryEndpoints,
} from "./takenStoryEndpoints.ts";
import {
  verifiedSnapshot,
  type VerifiedSnapshot,
} from "./verifiedBranchHistory.ts";

type ReviewCall = ReturnType<typeof localRecordGitCall>;
type PublishedEndpoints = Awaited<ReturnType<typeof publishedStoryEndpoints>>;

// The phase whose endpoints answer, and the verified trunk they were read at
// (absent when no check verified one).
export type ComparisonEndpoints = { readonly trunk?: string } & (
  | { readonly phase: "done"; readonly endpoints: PublishedEndpoints }
  | { readonly phase: "taken"; readonly endpoints: TakenStoryEndpoints }
);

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
  let snapshot = await verifiedSnapshot(source, refresh, signal);
  if (snapshot === undefined)
    return {
      phase: "done",
      endpoints: unavailable(
        `The published head of ${source.ref} could not be verified.`,
      ),
    };
  let read = await endpointsAt(source, identity, review, snapshot.trunk);
  if (read.phase === "done") return read;
  const branch = claimedStoryBranch(read.claim);
  if (branch !== undefined && snapshot.head(branch) === undefined) {
    const answering = await verifiedSnapshot(source, refresh, signal, {
      required: [branch],
      waitMs: Math.max(0, deadline - Date.now()),
    });
    if (answering === undefined)
      return {
        phase: "taken",
        trunk: snapshot.trunk,
        endpoints: unverifiedBranch(branch),
      };
    if (answering.trunk !== snapshot.trunk) {
      read = await endpointsAt(source, identity, review, answering.trunk);
      if (read.phase === "done") return read;
    }
    snapshot = answering;
  }
  return {
    phase: "taken",
    trunk: snapshot.trunk,
    endpoints: tipAt(read.claim, snapshot),
  };
}

// Done evidence at `trunk`, or the Taken claim there when none is recorded.
async function endpointsAt(
  source: PublishedSource,
  identity: string,
  review: ReviewCall,
  trunk: string,
): Promise<
  | Extract<ComparisonEndpoints, { phase: "done" }>
  | { readonly phase: "taken"; readonly claim: TakenClaimRead }
> {
  const done = await publishedStoryEndpoints(
    source,
    { repository: review.cwd, published: trunk },
    identity,
    review.signal,
  );
  if (done.kind !== "absent") return { phase: "done", trunk, endpoints: done };
  try {
    const claim = await takenStoryClaim(source, identity, review, trunk);
    return { phase: "taken", claim };
  } catch (error) {
    if (review.signal.aborted) throw error;
    return {
      phase: "taken",
      claim: unavailable(
        `Taken story comparison endpoints could not be read: ${gitProblem(error)}`,
      ),
    };
  }
}

const unverifiedBranch = (branch: string) =>
  unavailable(
    `The published head of the recorded story branch ${branch} could not be verified.`,
  );

// The claim's provisional tip in the snapshot that answered it.
function tipAt(
  claim: TakenClaimRead,
  snapshot: VerifiedSnapshot,
): TakenStoryEndpoints {
  if (claim.kind !== "claim") return claim;
  const { identity, mode, storyStart, agent, branch } = claim.facts;
  const facts = { identity, mode, storyStart, agent };
  if (mode === "trunk")
    return { kind: "facts", facts: { ...facts, liveTip: snapshot.trunk } };
  if (branch === undefined || branch === "")
    return unavailable(
      "The Taken story's live agent profile records Story Branch Mode without a branch name.",
    );
  if (!isSafeBranchName(branch))
    return unavailable("The recorded branch name is not usable.");
  const head = snapshot.head(branch);
  if (head === null)
    return unavailable(
      `The recorded story branch ${branch} is no longer published on origin.`,
    );
  if (head === undefined) return unverifiedBranch(branch);
  return { kind: "facts", facts: { ...facts, liveTip: head, branch } };
}
