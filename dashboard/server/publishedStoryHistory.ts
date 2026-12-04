// Raw history acquired for published story evidence and endpoint derivation.
// Claim recognition and owning/foreign selection stay with their consumers.
import {
  checkAncestry,
  isAncestor,
  isFullObjectId,
  runGit,
  type GitCall,
  type GitOutput,
} from "./gitRunner.ts";
import { sharedReachableHistory } from "./sharedReachableHistory.ts";
import {
  publishedProfileHistory,
  type PublishedProfileHistory,
} from "./publishedProfileHistory.ts";

export type RevisionParents = {
  readonly commit: string;
  readonly parents: readonly string[];
};

export type PublishedStoryHistory = PublishedProfileHistory & {
  // Profile paths at `head` mentioning `identity`: a history built at a pin,
  // the verified full trunk ID of a multi-story read, answers every head
  // through that pin's one profile read; otherwise the head's own query.
  readonly storyProfilePaths: (
    head: string,
    directory: string,
    identity: string,
  ) => Promise<readonly string[]>;
  readonly authoredAt: (
    head: string,
    email: string,
  ) => Promise<readonly RevisionParents[]>;
  readonly orderedAt: (head: string) => Promise<readonly string[]>;
  readonly mergesBetween: (
    head: string,
    excluded: string,
    topological?: boolean,
  ) => Promise<readonly RevisionParents[]>;
  readonly isAncestor: (
    ancestor: string,
    descendant: string,
  ) => Promise<boolean>;
  readonly worktreeConfig: (
    key: "author.name" | "author.email",
  ) => Promise<string>;
};

function rows(stdout: string): RevisionParents[] {
  return stdout
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [commit = "", ...parents] = line.split(" ");
      return { commit, parents };
    });
}

export function publishedStoryHistory(
  call: GitCall,
  pin?: string,
): PublishedStoryHistory {
  // Only immutable object queries belong to this recovery's reuse: full object
  // IDs on a call still running.
  const immutable = (revisions: readonly string[]) =>
    !call.signal?.aborted && revisions.every(isFullObjectId);
  // Include stdin: identical cat-file argv can ask for different objects.
  const reads = new Map<string, Promise<GitOutput>>();
  const readAt = (
    revisions: readonly string[],
    args: readonly string[],
    input = call.input,
  ): Promise<GitOutput> => {
    const options = input === undefined ? call : { ...call, input };
    if (!immutable(revisions)) return runGit(args, options);
    const key = JSON.stringify([args, input]);
    const existing = reads.get(key);
    if (existing !== undefined) return existing;
    const pending = runGit(args, options)
      .then((output) => {
        // A missing batch object may arrive in a later fetch. Keep that read
        // retryable, just like a command that could not read its objects.
        if (args[0] === "cat-file" && / missing(?:\n|$)/.test(output.stdout))
          reads.delete(key);
        return output;
      })
      .catch((error: unknown) => {
        reads.delete(key);
        throw error;
      });
    reads.set(key, pending);
    return pending;
  };
  // A full object ID can still have incomplete ancestry in a shallow repo.
  // Observe completeness once; an initially shallow reader keeps walking Git
  // after deepening, while immutable profile blobs remain reusable.
  let completeGraph: Promise<boolean> | undefined;
  const complete = () => {
    completeGraph ??= runGit(["rev-parse", "--is-shallow-repository"], call)
      .then(({ stdout }) => stdout.trim() === "false")
      .catch(() => false);
    return completeGraph;
  };
  const graphAt = async (
    revisions: readonly string[],
    args: readonly string[],
  ) => ((await complete()) ? readAt(revisions, args) : runGit(args, call));
  // A complete graph answers each head's pairs from one shared parent read.
  const shared = sharedReachableHistory({
    read: (input) =>
      runGit(
        ["rev-list", "--topo-order", "--parents", "--format=%ae", "--stdin"],
        { ...call, input },
      ),
    orderedAt: (head) => history.orderedAt(head),
  });
  // Ancestry between full object IDs is immutable, so a positive is kept, and
  // a negative once the graph is complete; a failed check reads as false.
  const ancestry = new Map<string, Promise<boolean>>();
  const knownAncestry = (ancestor: string, descendant: string) => {
    const key = `${ancestor} ${descendant}`;
    const existing = ancestry.get(key);
    if (existing !== undefined) return existing;
    const answer = async () =>
      ((await complete())
        ? await shared.isAncestor(ancestor, descendant)
        : undefined) ?? checkAncestry(ancestor, descendant, call);
    const pending = answer().then(
      async (is) => {
        if (!is && !(await complete())) ancestry.delete(key);
        return is;
      },
      () => {
        ancestry.delete(key);
        return false;
      },
    );
    ancestry.set(key, pending);
    return pending;
  };
  const profiles = publishedProfileHistory({
    read: readAt,
    graphAt,
    complete,
    orderedAt: (head) => history.orderedAt(head),
    isAncestor: (...pair) => history.isAncestor(...pair),
  });
  const history: PublishedStoryHistory = {
    ...profiles,
    storyProfilePaths: (head, directory, identity) =>
      pin === undefined
        ? profiles.matchingProfilePaths(head, directory, identity)
        : profiles.profilePathsWithin(pin, head, directory, identity),
    async authoredAt(head, email) {
      const found =
        immutable([head]) && (await complete())
          ? await shared.authoredAt(head, email)
          : undefined;
      if (found !== undefined) return found;
      return rows(
        (
          await graphAt(
            [head],
            [
              "rev-list",
              "--topo-order",
              "--parents",
              "--fixed-strings",
              `--author=<${email}>`,
              head,
            ],
          )
        ).stdout,
      );
    },
    async orderedAt(head) {
      return (await graphAt([head], ["rev-list", "--topo-order", head])).stdout
        .trim()
        .split("\n")
        .filter(Boolean);
    },
    async mergesBetween(head, excluded, topological = false) {
      return rows(
        (
          await graphAt(
            [head, excluded],
            [
              "rev-list",
              "--merges",
              "--parents",
              ...(topological ? ["--topo-order"] : []),
              head,
              `^${excluded}`,
            ],
          )
        ).stdout,
      );
    },
    isAncestor: (ancestor, descendant) =>
      immutable([ancestor, descendant])
        ? knownAncestry(ancestor, descendant)
        : isAncestor(ancestor, descendant, call),
    async worktreeConfig(key) {
      try {
        return (
          await runGit(["config", "--worktree", "--get", key], call)
        ).stdout.trim();
      } catch (error) {
        if (call.signal?.aborted === true) throw error;
        return "";
      }
    },
  };
  return history;
}
