// One server's project refresh: the pinned texts the Board publishes and the
// shared verified origin-trunk check, one generation and reuse clock per
// configured source, origin URL and Git credential
// (`./sharedVerifiedOriginTrunk.ts`). A server creates one for its lifetime
// (`./localBoundaries.ts`) and hands it to the authenticated read boundary
// (`./authenticatedRead.ts`) and the launch boundary (`./launchBoundary.ts`),
// so a Board open, fresh read, revision observation, follow-up admission and a
// Done Review open (`./storyReviewConfirmedTrunk.ts`) reach the same check.
// The server closes it last among them, ending a check still running. Its
// completion lookups let a Board opening's readers at one verified pin share
// one published completion lookup (`./sharedCompletionLookups.ts`).
// Each check that verifies trunk is followed by a pass that deletes the merged
// branches cloud executions left on origin (`./mergedCloudBranches.ts`).

import { MergedCloudBranches } from "./mergedCloudBranches.ts";
import { PinnedTexts } from "./pinnedTexts.ts";
import { RetainedAnswers } from "./retainedAnswers.ts";
import { RevisionMemo } from "./revisionMemo.ts";
import { CompletionLookups } from "./sharedCompletionLookups.ts";
import {
  SharedVerifiedOriginTrunk,
  type SharedVerifiedOriginTrunkOptions,
} from "./sharedVerifiedOriginTrunk.ts";

type Completions = Pick<CompletionLookups, "waitFor">;

export type ProjectRefreshOptions = SharedVerifiedOriginTrunkOptions & {
  readonly completions?: Completions;
  // The time a kept cloud branch rests by (`./judgedCloudBranches.ts`).
  readonly now?: () => number;
};

export class ProjectRefresh {
  // Answers at resolved commits outlive this process; nothing else here does.
  readonly pinned = new PinnedTexts(new RevisionMemo(new RetainedAnswers()));
  readonly trunks: SharedVerifiedOriginTrunk;
  readonly completions: Completions;
  readonly mergedCloudBranches: MergedCloudBranches;

  constructor({
    completions = new CompletionLookups(),
    now,
    ...checks
  }: ProjectRefreshOptions = {}) {
    this.trunks = new SharedVerifiedOriginTrunk({
      ...checks,
      onVerified: (source, revision) => {
        this.mergedCloudBranches.trunkVerified(source, revision);
      },
    });
    this.mergedCloudBranches = new MergedCloudBranches(
      this.trunks,
      this.pinned,
      now,
    );
    this.completions = completions;
  }

  async close(): Promise<void> {
    await Promise.all([this.mergedCloudBranches.close(), this.trunks.close()]);
  }
}
