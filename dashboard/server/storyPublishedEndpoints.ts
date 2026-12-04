// A configured project's published history, read from the Review repository
// its caller names.
import type { PublishedSource } from "../src/publishedSource.ts";
import { runGit, gitProblem, type GitCall } from "./gitRunner.ts";
import { locallyReadableReviewTarget } from "./reviewRepositoryStorage.ts";
import { publishedStoryHistory } from "./publishedStoryHistory.ts";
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
  const call = targetCall(repository, signal);
  try {
    const published = await fullRevision(target, call);
    if (namedCompletion !== undefined)
      await runGit(
        ["merge-base", "--is-ancestor", namedCompletion, published],
        call,
      );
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

// Many stories at one published target: the target resolves once to its full
// trunk ID, whose single profile read and immutable Git reads serve every
// story's completion lookup. A failed resolution answers each story as
// unavailable.
export function publishedStoriesReader(
  source: PublishedSource,
  { repository, published: target }: PublishedTarget,
  signal: AbortSignal,
  env?: GitCall["env"],
): (identity: string) => Promise<PublishedStoryEndpoints> {
  const call = targetCall(repository, signal, env);
  const pinned = fullRevision(target, call).then((pin) => ({
    pin,
    history: publishedStoryHistory(call, pin),
  }));
  pinned.catch(() => undefined);
  return async (identity) => {
    try {
      const { pin, history } = await pinned;
      return await storyCompletionEndpoints(
        source,
        identity,
        pin,
        call,
        undefined,
        history,
      );
    } catch (error) {
      if (signal.aborted) throw error;
      return unavailable(error);
    }
  };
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

const targetCall = (
  repository: string,
  signal: AbortSignal,
  env?: GitCall["env"],
): GitCall => ({
  cwd: repository,
  signal,
  maxBuffer: 64 * 1024 * 1024,
  ...(env === undefined ? {} : { env }),
});

// The full commit ID the published target names.
const fullRevision = async (target: string, call: GitCall) =>
  (
    await runGit(["rev-parse", "--verify", `${target}^{commit}`], call)
  ).stdout.trim();

const unavailable = (error: unknown): PublishedStoryEndpoints => ({
  kind: "unavailable",
  explanation: `Published completion history could not be read: ${gitProblem(error)}`,
});
