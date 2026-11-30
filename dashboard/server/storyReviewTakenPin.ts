// The pin a Taken Review open or file read uses throughout, chosen as every
// Review chooses its trunk (`./storyReviewConfirmedTrunk.ts`): the trunk and
// the story branch's covered head from the project's shared origin check
// (`./sharedVerifiedOriginTrunk.ts`), the last recorded confirmation, or,
// before any confirmation, the last Review sync. A file read asks no remote
// and reads a branch the check covered only as required at its Board-owned
// kept head, the head the open used.
import type { PublishedSource } from "../src/publishedSource.ts";
import type {
  ReviewSyncFailure,
  StoryReview,
} from "../src/storyReviewContract.ts";
import type { BoardConfirmation } from "./boardConfirmation.ts";
import { defaultGitOutputLimit, runGit, type GitCall } from "./gitRunner.ts";
import type { ConfirmedOriginTrunk } from "./originTrunkConfirmation.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  failedSyncExplanation,
  reviewRepositoryPath,
  type ReviewSyncDeadline,
  reviewSyncFailure,
  withSyncFailure,
} from "./reviewRepository.ts";
import { coveredHead } from "./sharedVerifiedOriginTrunk.ts";
import { chosenTrunk, unverified } from "./storyReviewConfirmedTrunk.ts";
import { keptHead } from "./verifiedBoardBranches.ts";

type Unavailable = Extract<StoryReview, { kind: "unavailable" }>;

const unavailable = (explanation: string): Unavailable => ({
  kind: "unavailable",
  explanation,
});

// The trunk and covered branch head one open or file read uses throughout.
export type TakenPin = {
  readonly trunk: string;
  // The branch's covered head, `null` for a confirmed absence, undefined
  // when no check covered it.
  readonly head: (branch: string) => Promise<string | null | undefined>;
  readonly syncFailure?: ReviewSyncFailure;
};

// A recorded confirmation's pin; a failed check keeps it, with the failure
// as a notice. A branch it does not watch reads at its kept head.
const pinAt = (
  recorded: BoardConfirmation,
  call: ReadCall,
  syncFailure?: ReviewSyncFailure,
): TakenPin => ({
  trunk: recorded.revision,
  head: async (branch) => {
    const watched = recorded.branches?.find((entry) => entry.branch === branch);
    return watched === undefined ? keptHead(branch, call) : watched.head;
  },
  ...withSyncFailure(syncFailure),
});

const confirmedPin = (
  trunk: Extract<ConfirmedOriginTrunk, { kind: "verified" }>,
): TakenPin => ({
  trunk: trunk.revision,
  head: (branch) => Promise.resolve(coveredHead(trunk, branch)),
});

export type TakenOpen = {
  readonly syncDeadline: ReviewSyncDeadline;
  readonly refresh: ProjectRefresh;
};

type ReadCall = GitCall & { readonly signal: AbortSignal };

// An open's pin from the shared check, demanding `required` branches; a
// file read's (no `opening`) from the last confirmation or Review sync.
export async function takenPin(
  source: PublishedSource,
  signal: AbortSignal,
  opening: TakenOpen | undefined,
  required: readonly string[] = [],
): Promise<TakenPin | Unavailable> {
  const call = {
    cwd: reviewRepositoryPath(source),
    signal,
    maxBuffer: defaultGitOutputLimit,
  };
  return chosenTrunk<TakenPin | Unavailable>(
    source,
    opening === undefined
      ? undefined
      : { ...opening, signal, demand: { required } },
    {
      verified: confirmedPin,
      recorded: (recorded, syncFailure) => pinAt(recorded, call, syncFailure),
      lastSync: () => syncedPin(source, call, opening?.syncDeadline),
    },
  );
}

// Before any shared confirmation, the last Review sync keeps an earlier
// sync readable, as a Done open's does, including a cold open's verified
// initial sync. An open first runs the legacy Review sync; a file read
// reads what it last synced.
async function syncedPin(
  source: PublishedSource,
  call: ReadCall,
  syncDeadline: ReviewSyncDeadline | undefined,
): Promise<TakenPin | Unavailable> {
  const { signal } = call;
  const failure =
    syncDeadline === undefined
      ? undefined
      : await reviewSyncFailure(source, signal, syncDeadline);
  const trunk = await syncedRef(source.ref, call);
  if (trunk === undefined)
    return unavailable(
      failedSyncExplanation(failure ?? { problem: unverified(source) }),
    );
  return {
    trunk,
    head: async (branch) => {
      const branchFailure =
        failure === undefined && syncDeadline !== undefined
          ? await reviewSyncFailure(source, signal, syncDeadline, branch)
          : undefined;
      if (branchFailure !== undefined && unpublishedRef(branchFailure))
        return null;
      return (await syncedRef(branch, call)) ?? null;
    },
    ...withSyncFailure(failure),
  };
}

// Origin answered that it publishes no such ref: a deleted or never
// published branch, not a failed sync.
const unpublishedRef = ({ problem }: ReviewSyncFailure) =>
  /couldn't find remote ref/i.test(problem);

// A ref as last synced by the legacy Review sync; absent when never synced.
async function syncedRef(
  ref: string,
  call: ReadCall,
): Promise<string | undefined> {
  try {
    return (
      await runGit(
        ["rev-parse", "--verify", `refs/remotes/origin/${ref}^{commit}`],
        call,
      )
    ).stdout.trim();
  } catch (error) {
    if (call.signal.aborted) throw error;
    return undefined;
  }
}
