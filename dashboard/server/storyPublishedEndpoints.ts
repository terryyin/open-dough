// A configured project's published history, read from a repository its caller
// names: the Review repository for reviews, the execution checkout for CI.
import { realpath } from "node:fs/promises";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  defaultGitOutputLimit,
  runGit,
  gitProblem,
  type GitCall,
} from "./gitRunner.ts";
import { fetchGitTarget } from "./gitTargetFetch.ts";
import { executionCheckout } from "./executionCheckout.ts";
import { locallyReadableReviewTarget } from "./reviewRepositoryStorage.ts";
import {
  storyCompletionEndpoints,
  type PublishedStoryEndpoints,
} from "./storyCompletionEndpoints.ts";

export type {
  PublishedStoryEndpointFacts,
  PublishedStoryEndpoints,
  StoryExecutionMode,
} from "./storyCompletionEndpoints.ts";

// A named completion must still belong to the `published` revision of this
// source's target in `repository`, which its caller has already brought up
// to date.
export async function publishedStoryEndpoints(
  source: PublishedSource,
  { repository, published: target }: PublishedTarget,
  identity: string,
  signal: AbortSignal,
  namedCompletion?: string,
): Promise<PublishedStoryEndpoints> {
  const call: GitCall = {
    cwd: repository,
    signal,
    maxBuffer: 64 * 1024 * 1024,
  };
  const git = async (...args: string[]) =>
    (await runGit(args, call)).stdout.trim();
  try {
    const published = await git("rev-parse", "--verify", `${target}^{commit}`);
    if (namedCompletion !== undefined)
      await git("merge-base", "--is-ancestor", namedCompletion, published);
    return await storyCompletionEndpoints(
      source,
      identity,
      namedCompletion ?? published,
      call,
      namedCompletion,
    );
  } catch (error) {
    if (signal.aborted) throw error;
    return unavailable(error);
  }
}

// Where the published target is read, and the revision that names it there.
export type PublishedTarget = {
  readonly repository: string;
  readonly published: string;
};

// The remote-tracking target a caller fetched into `repository`.
export const fetchedTarget = (
  source: PublishedSource,
  repository: string,
): PublishedTarget => ({ repository, published: `origin/${source.ref}` });

// Pin the last Review sync for readers that can reuse immutable history.
// If it has no readable commit yet, leave the ref for the reader's failure path.
export async function lastSyncedTarget(
  source: PublishedSource,
  repository: string,
  signal: AbortSignal,
): Promise<PublishedTarget> {
  const target = fetchedTarget(source, repository);
  const published = await locallyReadableReviewTarget(
    source,
    signal,
    repository,
  );
  return { ...target, published: published ?? target.published };
}

const unavailable = (error: unknown): PublishedStoryEndpoints => ({
  kind: "unavailable",
  explanation: `Published completion history could not be read: ${gitProblem(error)}`,
});

// CI reads its execution checkout after validating it and fetching its target.
export async function checkoutStoryEndpoints(
  source: PublishedSource,
  identity: string,
  signal: AbortSignal,
): Promise<PublishedStoryEndpoints> {
  const directory = executionCheckout(source).path;
  const call: GitCall = {
    cwd: directory,
    signal,
    maxBuffer: defaultGitOutputLimit,
  };
  try {
    const rootProblem = await checkoutRootProblem(directory, call);
    if (rootProblem !== undefined)
      return { kind: "unavailable", explanation: rootProblem };
    await fetchGitTarget("origin", source.ref, { ...call, signal });
  } catch (error) {
    if (signal.aborted) throw error;
    return unavailable(error);
  }
  return publishedStoryEndpoints(
    source,
    fetchedTarget(source, directory),
    identity,
    signal,
  );
}

// Why `directory` cannot stand for this project's own checkout: its Git
// walks up to a parent checkout's history.
export async function checkoutRootProblem(
  directory: string,
  call: GitCall,
): Promise<string | undefined> {
  return (await realpath(
    (await runGit(["rev-parse", "--show-toplevel"], call)).stdout.trim(),
  )) === (await realpath(directory))
    ? undefined
    : "The execution checkout no longer points to this project's Git root.";
}
