// One pass over a project's cloud launches, after a check verified its trunk
// (`./mergedCloudBranches.ts`): which merged story branches go from origin.
// It reads this machine's launch records and local history first, so a project
// without a closed, unsettled launch asks origin nothing.
//
// For the others one fresh check advertises trunk and their branches together.
// A branch goes only when that trunk revision holds the story's done record
// and contains the branch head from that same advertisement, and the push
// leases exactly that head, so origin refuses it once the branch has moved.
// Anything uncertain deletes nothing and is tried after the next check.
import type { LaunchRecord } from "../src/agentLaunch.ts";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import { dashboardDeletesMergedBranch } from "../src/cloudStory.ts";
import { isCloudRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { GhFailure } from "./ghFailure.ts";
import {
  githubGitCredentials,
  githubGitEnvironment,
} from "./githubGitTransport.ts";
import {
  checkAncestry,
  defaultGitOutputLimit,
  GitFailure,
  gitProblem,
  runGitUntilClosed,
  type GitCall,
} from "./gitRunner.ts";
import { hostedTakeBranch, type HostedExecution } from "./hostedTakeBranch.ts";
import { changeSessionRecord, keptRecords } from "./launchRecordStore.ts";
import type { ConfirmedOriginTrunk } from "./originTrunkConfirmation.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import type { SharedVerifiedOriginTrunk } from "./sharedVerifiedOriginTrunk.ts";
import { storyClosedAt } from "./storyClosure.ts";
import { branchRef } from "./verifiedBoardBranches.ts";

type VerifiedTrunk = Extract<ConfirmedOriginTrunk, { kind: "verified" }>;

// What one judgement of a launch's branch found.
type BranchOutcome =
  // The branch is gone from origin, whoever removed it.
  | { readonly kind: "gone" }
  // Origin was not reached, or did not confirm trunk and branch together.
  | { readonly kind: "unconfirmed" }
  // The confirmed trunk no longer holds the closure.
  | { readonly kind: "open" }
  // The branch holds commits trunk lacks.
  | { readonly kind: "unmerged" }
  // Origin kept the same head and answered this.
  | { readonly kind: "refused"; readonly answer: string };

type Launch = HostedExecution & { readonly record: LaunchRecord };
type LaunchBranch = Launch & { readonly branch: string };

// What a pass works with. Aborting `closing` starts no further check or push.
export type BranchPass = {
  readonly source: PublishedSource;
  readonly trunks: Pick<SharedVerifiedOriginTrunk, "demand">;
  readonly pinned: PinnedTexts;
  readonly closing: AbortSignal;
  readonly report: (error: unknown) => void;
};

// The launches whose branch this dashboard still has to see gone.
const unsettledLaunches = (records: readonly LaunchRecord[]) =>
  records.flatMap((record): Launch[] => {
    const { request, hostedLaunch } = record;
    return isCloudRequest(request) &&
      request.workflow === "execution" &&
      dashboardDeletesMergedBranch(request.host) &&
      request.cloudRevision !== undefined &&
      hostedLaunch !== undefined &&
      hostedLaunch.settled !== true
      ? [
          {
            record,
            launch: hostedLaunch.id,
            identity: request.identity,
            from: request.cloudRevision,
          },
        ]
      : [];
  });

// Each launch is judged on its own: one that cannot be read is reported and
// leaves the others to their own answer.
async function judgeEach<T, Answer>(
  { report }: BranchPass,
  launches: readonly T[],
  judge: (launch: T) => Promise<Answer>,
): Promise<Answer[]> {
  const judged = await Promise.allSettled(launches.map(judge));
  return judged.flatMap((result) => {
    if (result.status === "fulfilled") return [result.value];
    report(result.reason);
    return [];
  });
}

export async function deleteMergedCloudBranches(
  pass: BranchPass,
  revision: string,
): Promise<void> {
  const { source, closing } = pass;
  const call: GitCall = {
    cwd: reviewRepositoryPath(source),
    signal: closing,
    env: { ...githubGitEnvironment, LC_ALL: "C" },
    maxBuffer: defaultGitOutputLimit,
  };
  const launches = unsettledLaunches(await keptRecords(source.id));
  const closed = (
    await judgeEach(pass, launches, async (launch): Promise<LaunchBranch[]> => {
      if (!(await storyClosedAt(source, launch.identity, revision, call)))
        return [];
      const branch = await hostedTakeBranch(source, launch, revision, call);
      return branch === undefined ? [] : [{ ...launch, branch }];
    })
  ).flat();
  if (closed.length === 0) return;
  const checked = await freshTrunk(
    pass,
    closed.map(({ branch }) => branch),
  );
  await judgeEach(pass, closed, async (launch) => {
    const outcome = await branchOutcome(pass, launch, checked, call);
    if (outcome.kind === "gone") await settle(source, launch);
  });
}

// Trunk and the branches from one new advertisement, or undefined when
// origin did not confirm them together. An unrecorded confirmation answers
// with the former trunk beside new heads, so it does not count.
async function freshTrunk(
  { source, trunks, pinned, closing }: BranchPass,
  required: readonly string[],
): Promise<VerifiedTrunk | undefined> {
  try {
    const demanded = await trunks.demand(source, pinned, closing, {
      fresh: true,
      required,
    });
    if (demanded.kind !== "observed") return undefined;
    const { trunk } = demanded.value;
    return trunk.kind === "verified" && trunk.unrecorded !== true
      ? trunk
      : undefined;
  } catch (error) {
    // The check itself did not answer; the next one is asked again.
    if (error instanceof GhFailure) return undefined;
    throw error;
  }
}

async function branchOutcome(
  pass: BranchPass,
  { identity, branch }: LaunchBranch,
  first: VerifiedTrunk | undefined,
  call: GitCall,
): Promise<BranchOutcome> {
  let trunk = first;
  let refused: { head: string; answer: string } | undefined;
  for (;;) {
    // Only `required` heads share trunk's advertisement: a newly watched
    // branch among `branches` was asked later.
    const head = trunk?.required?.find(
      (entry) => entry.branch === branch,
    )?.head;
    if (trunk === undefined || head === undefined)
      return { kind: "unconfirmed" };
    if (head === null) return { kind: "gone" };
    if (refused?.head === head)
      return { kind: "refused", answer: refused.answer };
    if (!(await storyClosedAt(pass.source, identity, trunk.revision, call)))
      return { kind: "open" };
    if (!(await checkAncestry(head, trunk.revision, call)))
      return { kind: "unmerged" };
    const answer = await refusalOfDeletion(branch, head, call);
    if (answer === undefined) return { kind: "gone" };
    refused = { head, answer };
    trunk = await freshTrunk(pass, [branch]);
  }
}

// Deletes `branch` from origin while its head is still `head`, answering what
// Git said when it did not. Closing leaves a push that has begun to its own
// bound, so its result is known.
async function refusalOfDeletion(
  branch: string,
  head: string,
  call: GitCall,
): Promise<string | undefined> {
  call.signal?.throwIfAborted();
  const ref = branchRef(branch);
  try {
    await runGitUntilClosed(
      [
        ...githubGitCredentials,
        "push",
        "--porcelain",
        `--force-with-lease=${ref}:${head}`,
        "origin",
        `:${ref}`,
      ],
      { ...call, signal: AbortSignal.timeout(readWaitLimitMs) },
    );
    return undefined;
  } catch (error) {
    if (error instanceof GitFailure) return gitProblem(error);
    throw error;
  }
}

// Records that the branch is gone, so later passes leave the launch alone.
const settle = (source: PublishedSource, { record, launch }: Launch) =>
  changeSessionRecord(source.id, record.session, (kept) =>
    kept.hostedLaunch?.id === launch
      ? { ...kept, hostedLaunch: { ...kept.hostedLaunch, settled: true } }
      : kept,
  );
