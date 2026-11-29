// The pin a Taken Review open or file read uses throughout: the trunk and
// the story branch's covered head from the project's shared origin check
// (`./sharedVerifiedOriginTrunk.ts`), the last recorded confirmation when a
// check fails, or, before any confirmation, the legacy Review sync.
import type { PublishedSource } from "../src/publishedSource.ts";
import type {
  ReviewSyncFailure,
  StoryReview,
} from "../src/storyReviewContract.ts";
import {
  boardConfirmation,
  type BoardConfirmation,
} from "./boardConfirmation.ts";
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
import { demandedTrunk, unverified } from "./storyReviewConfirmedTrunk.ts";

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

// The last recorded confirmation and its watched branch heads. A named file
// read uses it with no remote request.
export async function recordedPin(
  source: PublishedSource,
): Promise<TakenPin | undefined> {
  const recorded = await boardConfirmation(
    reviewRepositoryPath(source),
    source.ref,
  );
  return recorded === undefined ? undefined : pinAt(recorded);
}

// A recorded confirmation's pin; a failed check keeps it, with the failure
// as a notice.
const pinAt = (
  recorded: BoardConfirmation,
  syncFailure?: ReviewSyncFailure,
): TakenPin => ({
  trunk: recorded.revision,
  head: (branch) =>
    Promise.resolve(
      recorded.branches?.find((entry) => entry.branch === branch)?.head,
    ),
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

// An open's pin from the shared check, demanding `required` branches.
export async function openedTakenPin(
  source: PublishedSource,
  signal: AbortSignal,
  { refresh, syncDeadline }: TakenOpen,
  required: readonly string[],
): Promise<TakenPin | Unavailable> {
  const demanded = await demandedTrunk(
    source,
    signal,
    refresh,
    syncDeadline,
    required,
  );
  if ("trunk" in demanded) return confirmedPin(demanded.trunk);
  if ("recorded" in demanded)
    return pinAt(demanded.recorded, demanded.syncFailure);
  return legacyPin(source, signal, syncDeadline);
}

// Before any shared confirmation, the legacy Review sync keeps an earlier
// sync readable, as a Done open's does, including a cold open's verified
// initial sync.
async function legacyPin(
  source: PublishedSource,
  signal: AbortSignal,
  syncDeadline: ReviewSyncDeadline,
): Promise<TakenPin | Unavailable> {
  const failure = await reviewSyncFailure(source, signal, syncDeadline);
  const call = {
    cwd: reviewRepositoryPath(source),
    signal,
    maxBuffer: defaultGitOutputLimit,
  };
  const trunk = await syncedRef(source.ref, call);
  if (trunk === undefined)
    return unavailable(
      failedSyncExplanation(failure ?? { problem: unverified(source) }),
    );
  return {
    trunk,
    head: async (branch) => {
      const branchFailure =
        failure === undefined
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
  call: GitCall & { readonly signal: AbortSignal },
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
