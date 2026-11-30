// Intent shares one admission rule over the Review repository's fetched
// target. Warm reads stay local and cold reads join the shared fetch.
import type { PublishedSource } from "../src/publishedSource.ts";
import { boardConfirmation } from "./boardConfirmation.ts";
import { isAncestor, runGit } from "./gitRunner.ts";
import {
  localRecordGitCall,
  PinnedRecordFailure,
} from "./localPinnedRecords.ts";
import type { Outcome } from "./readOutcome.ts";
import { syncedReviewRepository } from "./reviewRepositoryStorage.ts";

export const unpublishedRevision: Extract<
  Outcome,
  { readonly kind: "refused" }
> = {
  kind: "refused",
  status: 409,
  message: "That revision is not published on this project's target.",
};

export async function publishedTree(
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<string | undefined> {
  const call = localRecordGitCall(source, signal);
  const target = `refs/remotes/origin/${source.ref}`;
  const confirmed = await boardConfirmation(call.cwd, source.ref);
  // The durable confirmation is the Board's published evidence. Its mutable
  // staging ref may already hold the next candidate.
  const onBoard =
    confirmed !== undefined &&
    (revision === confirmed.revision ||
      (await isAncestor(revision, confirmed.revision, call)));
  if (!onBoard && !(await isAncestor(revision, target, call))) {
    signal.throwIfAborted();
    await syncedReviewRepository(source, signal);
    const contained = await isAncestor(revision, target, call);
    signal.throwIfAborted();
    if (!contained) return undefined;
  }
  signal.throwIfAborted();
  return (
    await runGit(["rev-parse", "--verify", `${revision}^{tree}`], call)
  ).stdout.trim();
}

// Intent record reads report a failure to open the published tree as
// retryable. A revision outside the published target is still refused.
export async function publishedIntentRecordTree(
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<string | undefined> {
  try {
    return await publishedTree(source, revision, signal);
  } catch {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable", "transient");
  }
}
