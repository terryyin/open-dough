// A judged branch's history for a CI status read (`./intentCiStatusRead.ts`):
// the head the server's shared origin-trunk check verified
// (`./sharedVerifiedOriginTrunk.ts`), joined with the Board's refresh, and
// its first parents read from Review with local-only Git
// (`./localPinnedRecords.ts`). The configured ref is judged at the verified
// trunk; a story branch requires the check's exact coverage, even outside the
// Board's watch, and is judged at its covered head. Only a confirmed absence
// gives the branch's unpublished judgment; any check that answers no
// verified head gives an unverified unread one, so no provider history is
// asked. A `fresh` history (a new launch's base, `./baseCiStartGate.ts`) is
// answered only by a check begun after it asked, so a reused pass cannot
// stand in.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { BranchHistory } from "./baseCiJudgment.ts";
import { judgedRevisions, unread } from "./baseCiNearest.ts";
import { firstParentHistory } from "./baseCiRevisionGit.ts";
import { localRecordGitCall } from "./localPinnedRecords.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  coveredHead,
  type OriginTrunkDemand,
  type SharedVerifiedOriginTrunk,
} from "./sharedVerifiedOriginTrunk.ts";

export function verifiedBranchHistory(
  source: PublishedSource,
  branch: string,
  pinned: PinnedTexts,
  trunks: SharedVerifiedOriginTrunk,
  fresh = false,
): BranchHistory {
  return async (signal) => {
    const head = await verifiedBranchHead(
      source,
      branch,
      { pinned, trunks },
      signal,
      fresh,
    );
    if (head === null)
      return {
        ...unread(`${branch} is not published on origin`),
        unpublished: true,
      };
    if (head === undefined)
      return {
        ...unread(`The published head of ${branch} could not be verified`),
        unverified: true,
      };
    return pinnedBranchHistory(source, branch, head)(signal);
  };
}

// The head a fresh check has already verified for an admission.
export function pinnedBranchHistory(
  source: PublishedSource,
  branch: string,
  head: string,
): BranchHistory {
  return async (signal) => {
    const commits = await firstParentHistory(
      head,
      localRecordGitCall(source, signal),
      judgedRevisions,
    );
    return commits.length === 0
      ? unread(`No commit history was found for ${branch}`)
      : commits;
  };
}

// The head the shared check verified for `branch`, joining the Board's
// refresh: the trunk revision for the configured ref, a story branch's exact
// covered head, `null` for a confirmed absence, or undefined when the check
// answered no verified head. A departed demand rethrows its abort.
async function verifiedBranchHead(
  source: PublishedSource,
  branch: string,
  refresh: Pick<ProjectRefresh, "pinned" | "trunks">,
  signal: AbortSignal,
  fresh = false,
): Promise<string | null | undefined> {
  const trunkRef = branch === source.ref;
  const snapshot = await verifiedSnapshot(
    source,
    refresh,
    signal,
    trunkRef ? { fresh } : { fresh, required: [branch] },
  );
  if (snapshot === undefined) return undefined;
  return trunkRef ? snapshot.trunk : snapshot.head(branch);
}

// One answering check, as a comparison's endpoints read it
// (`./storyComparisonEndpoints.ts`): its verified trunk and each branch it
// covered, by `coveredHead`. Undefined when the check answered no verified
// head.
export type VerifiedSnapshot = {
  readonly trunk: string;
  readonly head: (branch: string) => string | null | undefined;
};

export async function verifiedSnapshot(
  source: PublishedSource,
  { pinned, trunks }: Pick<ProjectRefresh, "pinned" | "trunks">,
  signal: AbortSignal,
  demand: OriginTrunkDemand = {},
): Promise<VerifiedSnapshot | undefined> {
  const demanded = await trunks.demand(source, pinned, signal, demand);
  if (demanded.kind === "departed") {
    signal.throwIfAborted();
    throw signal.reason;
  }
  const trunk = demanded.kind === "observed" ? demanded.value.trunk : undefined;
  if (trunk?.kind !== "verified" || trunk.unrecorded === true) return undefined;
  return {
    trunk: trunk.revision,
    head: (branch) => coveredHead(trunk, branch),
  };
}
