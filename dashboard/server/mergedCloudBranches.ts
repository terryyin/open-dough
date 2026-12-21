// Has the merged story branches that cloud executions launched from this
// machine leave on origin deleted, when their cloud cannot
// (`../src/cloudStory.ts`). Each check that verified trunk
// (`./projectRefresh.ts`) is followed by a pass over the project's launches
// (`./cloudBranchDeletion.ts`), at most one at a time for each project, which
// never delays that check's answer.
import type { PublishedSource } from "../src/publishedSource.ts";
import { deleteMergedCloudBranches } from "./cloudBranchDeletion.ts";
import { JudgedCloudBranches } from "./judgedCloudBranches.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import type { SharedVerifiedOriginTrunk } from "./sharedVerifiedOriginTrunk.ts";

// One project's running pass, and the trunk revision last verified meanwhile.
type Pass = { verified: string; ended: Promise<void> };

export class MergedCloudBranches {
  private readonly passes = new Map<string, Pass>();
  private readonly closing = new AbortController();
  private readonly judged: JudgedCloudBranches;

  constructor(
    private readonly trunks: Pick<SharedVerifiedOriginTrunk, "demand">,
    private readonly pinned: PinnedTexts,
    now: () => number = Date.now,
  ) {
    this.judged = new JudgedCloudBranches(now);
  }

  // Starts the project's pass over trunk at `revision`. While one runs it only
  // notes the revision, so the pass's own check starts no second pass; a
  // revision the running pass did not start from is judged once it ends.
  trunkVerified(source: PublishedSource, revision: string): void {
    const key = JSON.stringify([source.id, source.repository, source.ref]);
    const running = this.passes.get(key);
    if (running !== undefined) {
      running.verified = revision;
      return;
    }
    if (this.closing.signal.aborted) return;
    const pass: Pass = { verified: revision, ended: Promise.resolve() };
    this.passes.set(key, pass);
    pass.ended = this.untilJudged(source, pass).finally(() => {
      this.passes.delete(key);
    });
  }

  // Settles once every pass now running has ended.
  async ended(): Promise<void> {
    await Promise.all([...this.passes.values()].map(({ ended }) => ended));
  }

  // Starts no further check or push and waits for a push already running.
  async close(): Promise<void> {
    this.closing.abort();
    await this.ended();
  }

  private async untilJudged(source: PublishedSource, pass: Pass) {
    let judged: string;
    do {
      judged = pass.verified;
      // Nothing waits for a pass, so its failure is reported here; the next
      // verified check tries again.
      const report = (error: unknown) => {
        this.report(source, error);
      };
      await deleteMergedCloudBranches(
        {
          source,
          trunks: this.trunks,
          pinned: this.pinned,
          judged: this.judged,
          closing: this.closing.signal,
          report,
        },
        judged,
      ).catch(report);
    } while (pass.verified !== judged && !this.closing.signal.aborted);
  }

  private report(source: PublishedSource, error: unknown) {
    if (this.closing.signal.aborted) return;
    console.warn(
      `A merged cloud branch of ${source.repository} could not be judged and stays on origin.`,
      error,
    );
  }
}
