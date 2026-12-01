// Acquisition used by the authenticated story comparison read. Endpoint facts
// remain owned by the published Git readers; build selection consumes the
// same external history/provider/artifact boundary in every caller. Done
// evidence and a Trunk Mode Taken claim are read in Review at the trunk the
// mounted refresh verified (`./verifiedBranchHistory.ts`), which is also
// the ceiling for later trunk builds; ancestry, workflow-at-revision and
// subjects come from Review. CI settings and adapter commands stay in the
// execution checkout, whose root must be the project's own for an adapter.
// A Story Branch Taken claim still acquires its tip in the execution
// checkout and walks it there.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { BaseCiJudgment } from "./baseCiNearest.ts";
import {
  comparisonBuildSource,
  type ComparisonBuildSource,
} from "./comparisonBuildSource.ts";
import { ciConfiguration } from "./baseCiJudgment.ts";
import {
  defaultGitOutputLimit,
  gitProblem,
  runGit,
  type GitCall,
} from "./gitRunner.ts";
import { executionCheckout } from "./executionCheckout.ts";
import { lookupContext } from "./intentCiComparisonSlots.ts";
import { localRecordGitCall } from "./localPinnedRecords.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { verifiedBranchHead } from "./verifiedBranchHistory.ts";
import { readableRecordsByProject } from "./launchRecordStore.ts";
import { readStoredLandedCiHistory } from "./landedCiHistoryStore.ts";
import type { LandingReceiptFacts } from "./landedCiReceipt.ts";
import { observationNow } from "./observationClock.ts";
import {
  checkoutRootProblem,
  publishedStoryEndpoints,
  type PublishedStoryEndpointFacts,
} from "./storyPublishedEndpoints.ts";
import {
  takenStoryClaim,
  takenStoryEndpoints,
  type TakenStoryEndpoints,
} from "./takenStoryEndpoints.ts";

// The mounted refresh whose verified trunk admits a comparison's Git.
export type ComparisonRefresh = Pick<ProjectRefresh, "pinned" | "trunks">;

export type ComparisonBuildContext =
  | { readonly builds: ComparisonBuildSource }
  | { readonly judgment: BaseCiJudgment }
  | { readonly unavailable: string };

export type StoryCiComparisonSource = {
  readonly publishedEndpoints: (
    identity: string,
  ) => Promise<
    | { readonly kind: "facts"; readonly facts: PublishedStoryEndpointFacts }
    | { readonly kind: "unavailable"; readonly explanation: string }
    | { readonly kind: "absent" }
  >;
  readonly takenEndpoints: (identity: string) => Promise<TakenStoryEndpoints>;
  readonly buildsFor: (
    branch: string | undefined,
  ) => Promise<ComparisonBuildContext>;
  readonly verifyRevision: (revision: string) => Promise<void>;
  readonly trunkHead: string;
  readonly project: Pick<PublishedSource, "id" | "ref">;
  readonly landingReceipts: () => Promise<LandingReceiptFacts>;
  readonly observationNow: () => number;
};

// `home` names the machine whose launch and history documents receipt reading
// uses; absent, this machine (the authenticated adapter's default).
export function storyCiComparisonSource(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ComparisonRefresh,
  home?: string,
): StoryCiComparisonSource {
  const review = localRecordGitCall(source, signal);
  let admitted: Promise<string | null | undefined> | undefined;
  const verified = () => {
    admitted ??= verifiedBranchHead(source, source.ref, refresh, signal);
    return admitted;
  };
  const unverified = {
    kind: "unavailable",
    explanation: `The published head of ${source.ref} could not be verified.`,
  } as const;
  let trunkHead = "";
  // Until a Story Branch claim reads its covered tip in Review, its tip is
  // fetched into, and walked in, the execution checkout.
  let history: GitCall | undefined = review;
  return {
    async publishedEndpoints(identity) {
      const pin = await verified();
      if (typeof pin !== "string") return unverified;
      trunkHead = pin;
      return publishedStoryEndpoints(
        source,
        { repository: review.cwd, published: pin },
        identity,
        signal,
      );
    },
    async takenEndpoints(identity) {
      const pin = await verified();
      if (typeof pin !== "string") return unverified;
      trunkHead = pin;
      try {
        const taken = await takenStoryClaim(source, identity, review, pin);
        if (taken.kind !== "claim") return taken;
        const { identity: claimed, mode, storyStart, agent } = taken.facts;
        if (mode === "story-branch") {
          history = undefined;
          return await takenStoryEndpoints(source, identity, signal);
        }
        const facts = { identity: claimed, mode, storyStart, agent };
        return { kind: "facts", facts: { ...facts, liveTip: pin } };
      } catch (error) {
        if (signal.aborted) throw error;
        return {
          kind: "unavailable",
          explanation: `Taken story comparison endpoints could not be read: ${gitProblem(error)}`,
        };
      }
    },
    async buildsFor(branch) {
      const rootProblem = await adapterRootProblem(source, signal);
      if (rootProblem !== undefined) return { unavailable: rootProblem };
      const context = await lookupContext(
        source,
        signal,
        branch,
        history === undefined ? {} : { git: history },
      );
      if ("unavailable" in context) return context;
      const { call, workflow, lookupOrGap } = context;
      if ("state" in lookupOrGap) return { judgment: lookupOrGap };
      return {
        builds: comparisonBuildSource(lookupOrGap, call, workflow, {
          repository: source.repository,
          signal,
        }),
      };
    },
    async verifyRevision(revision) {
      await runGit(["rev-parse", "--verify", `${revision}^{commit}`], review);
    },
    // The literal verified trunk, the ceiling for later trunk builds.
    get trunkHead() {
      return trunkHead;
    },
    project: source,
    landingReceipts: () => comparisonLandingReceipts(home),
    observationNow,
  };
}

// An adapter runs in the execution checkout, so it must be the project's own
// Git root; GitHub Actions needs no checkout Git.
async function adapterRootProblem(
  source: PublishedSource,
  signal: AbortSignal,
): Promise<string | undefined> {
  let settings: string;
  try {
    settings = executionCheckout(source).path;
  } catch {
    return undefined; // The lookup reports an unknown checkout.
  }
  if (ciConfiguration(settings).adapter === undefined) return undefined;
  try {
    return await checkoutRootProblem(settings, {
      cwd: settings,
      signal,
      maxBuffer: defaultGitOutputLimit,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    return `The execution checkout could not be read: ${gitProblem(error)}`;
  }
}

// Launch and retained history documents on the machine `home` names.
export async function comparisonLandingReceipts(
  home?: string,
): Promise<LandingReceiptFacts> {
  const [launchesByProject, retained] = await Promise.all([
    readableRecordsByProject(home),
    readStoredLandedCiHistory(home),
  ]);
  return { launchesByProject, retained };
}
