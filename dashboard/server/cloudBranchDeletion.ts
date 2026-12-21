// One pass over a project's cloud launches, after a check verified its trunk
// (`./mergedCloudBranches.ts`): which merged story branches go from origin.
// It reads this machine's launch records and local history first, so a project
// without a closed, unsettled launch asks origin nothing.
//
// For the others one fresh check advertises trunk and their branches together.
// A branch goes only when that trunk revision holds the story's done record
// and contains the branch head from that same advertisement, and the push
// leases exactly that head, so origin refuses it once the branch has moved.
// Anything uncertain deletes nothing and is tried after the next check. A
// branch that stays after the closure gets its reason on the launch record and
// then rests (`./judgedCloudBranches.ts`).
import { isDeepStrictEqual } from "node:util";
import type { LaunchRecord } from "../src/agentLaunch.ts";
import { dashboardDeletesMergedBranch } from "../src/cloudStory.ts";
import type { BranchStays, HostedLaunch } from "../src/hostedLaunch.ts";
import { isCloudRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { GhFailure } from "./ghFailure.ts";
import { githubGitEnvironment } from "./githubGitTransport.ts";
import {
  checkAncestry,
  defaultGitOutputLimit,
  type GitCall,
} from "./gitRunner.ts";
import { hostedTakeBranch, type HostedExecution } from "./hostedTakeBranch.ts";
import type { JudgedCloudBranches } from "./judgedCloudBranches.ts";
import { refusalOfDeletion } from "./cloudBranchPush.ts";
import { changeSessionRecord, keptRecords } from "./launchRecordStore.ts";
import type { ConfirmedOriginTrunk } from "./originTrunkConfirmation.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import type { SharedVerifiedOriginTrunk } from "./sharedVerifiedOriginTrunk.ts";
import { storyClosedAt } from "./storyClosure.ts";

type VerifiedTrunk = Extract<ConfirmedOriginTrunk, { kind: "verified" }>;

// What one judgement of a launch's branch found.
type BranchOutcome =
  // The branch is gone from origin, whoever removed it.
  | { readonly kind: "gone" }
  // Origin was not reached, or did not confirm trunk and branch together.
  | { readonly kind: "unconfirmed" }
  // The confirmed trunk no longer holds the closure.
  | { readonly kind: "open" }
  // The branch stays although `revision`, trunk's, holds the closure.
  | {
      readonly kind: "stays";
      readonly why: BranchStays;
      readonly revision: string;
    };

type Launch = HostedExecution & { readonly record: LaunchRecord };
type LaunchBranch = Launch & { readonly branch: string };

// What a pass works with. Aborting `closing` starts no further check or push.
export type BranchPass = {
  readonly source: PublishedSource;
  readonly trunks: Pick<SharedVerifiedOriginTrunk, "demand">;
  readonly pinned: PinnedTexts;
  readonly judged: JudgedCloudBranches;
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
// leaves the others to their own answer. It then rests like a kept branch.
async function judgeEach<T extends Launch, Answer>(
  { judged, report }: BranchPass,
  revision: string,
  launches: readonly T[],
  judge: (launch: T) => Promise<Answer>,
): Promise<Answer[]> {
  const answers = await Promise.all(
    launches.map(async (launch) => {
      try {
        return [await judge(launch)];
      } catch (error) {
        report(error);
        judged.note(launch.launch, revision);
        return [];
      }
    }),
  );
  return answers.flat();
}

export async function deleteMergedCloudBranches(
  pass: BranchPass,
  revision: string,
): Promise<void> {
  const { source, judged, closing } = pass;
  const call: GitCall = {
    cwd: reviewRepositoryPath(source),
    signal: closing,
    env: { ...githubGitEnvironment, LC_ALL: "C" },
    maxBuffer: defaultGitOutputLimit,
  };
  const launches = unsettledLaunches(await keptRecords(source.id)).filter(
    ({ launch }) => !judged.rests(launch, revision),
  );
  const closed = (
    await judgeEach(
      pass,
      revision,
      launches,
      async (launch): Promise<LaunchBranch[]> => {
        if (!(await storyClosedAt(source, launch.identity, revision, call))) {
          await keepBranchState(source, launch, {});
          return [];
        }
        const branch = await hostedTakeBranch(source, launch, revision, call);
        return branch === undefined ? [] : [{ ...launch, branch }];
      },
    )
  ).flat();
  if (closed.length === 0) return;
  const checked = await freshTrunk(
    pass,
    closed.map(({ branch }) => branch),
  );
  await judgeEach(pass, revision, closed, async (launch) => {
    const outcome = await branchOutcome(pass, launch, checked, call);
    if (outcome.kind === "gone")
      await keepBranchState(source, launch, { settled: true });
    if (outcome.kind === "open") await keepBranchState(source, launch, {});
    if (outcome.kind === "stays") {
      await keepBranchState(source, launch, { stays: outcome.why });
      judged.note(launch.launch, outcome.revision);
    }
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
    const { revision } = trunk;
    if (refused?.head === head)
      return {
        kind: "stays",
        why: { kind: "refused", branch, answer: refused.answer },
        revision,
      };
    if (!(await storyClosedAt(pass.source, identity, revision, call)))
      return { kind: "open" };
    if (!(await checkAncestry(head, revision, call)))
      return {
        kind: "stays",
        why: { kind: "unmerged", branch, trunk: pass.source.ref },
        revision,
      };
    const answer = await refusalOfDeletion(branch, head, call);
    if (answer === undefined) return { kind: "gone" };
    refused = { head, answer };
    trunk = await freshTrunk(pass, [branch]);
  }
}

// Keeps what this dashboard now knows of the launch's branch, in place of what
// its record said. A record that already says so is not written again.
async function keepBranchState(
  source: PublishedSource,
  { record, launch }: Launch,
  state: Pick<HostedLaunch, "settled" | "stays">,
): Promise<void> {
  const next: HostedLaunch = { id: launch, ...state };
  if (isDeepStrictEqual(record.hostedLaunch, next)) return;
  await changeSessionRecord(source.id, record.session, (kept) =>
    kept.hostedLaunch?.id === launch && kept.hostedLaunch.settled !== true
      ? { ...kept, hostedLaunch: next }
      : kept,
  );
}
