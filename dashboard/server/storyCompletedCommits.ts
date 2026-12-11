// A completion attributes every recorded owner and its owning merges' own
// edits, returning the story's commits in published history order.
// Claim evidence (without merge decomposition) is shared with endpoint
// recovery so CI comparison can name builds independently of Review.
import type { PublishedStoryHistory } from "./publishedStoryHistory.ts";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { gitExitedOne, runGit, type GitCall } from "./gitRunner.ts";
import { mergeTreeOutput } from "./mergeTreeOutput.ts";
import { owningMergeEdits } from "./storyCompletedMergeEdits.ts";
import {
  publishedStoryEvidence,
  publishedStoryAgents,
  type PublishedCommit,
  type ReviewedStory,
} from "./storyPublishedEvidence.ts";

// The story start and the history owned by the story before merge attribution.
// `history` is the reader that recovered it, so one open or file read
// attributes with the same reuse.
export type PublishedStoryCommitEvidence = {
  readonly commits: PublishedCommit[];
  readonly storyStart: string;
  readonly owningMerges: ReadonlySet<string>;
  readonly history: PublishedStoryHistory;
};

// For a completion, the story start is the octopus base of the claims' parents.
export type CompletedStoryClaimEvidence = PublishedStoryCommitEvidence & {
  readonly claims: readonly string[];
};

// A story owns its attributed commits and the edits introduced by its merges.
type PublishedStoryAttribution = {
  readonly commits: PublishedCommit[];
  readonly resolutions: ReadonlyMap<string, string>;
};

// Claims count only as ancestors of `doneRecordAdded`, the commit that added
// the story's done record: a later claim cannot take over a finished story's
// recovery.
export async function completedStoryClaimEvidence(
  story: ReviewedStory,
  completion: string,
  agent: string,
  call: GitCall,
  doneRecordAdded: string,
  history: PublishedStoryHistory,
): Promise<CompletedStoryClaimEvidence | { explanation: string }> {
  const evidenceOf = async (owner: string) => {
    const found = await publishedStoryEvidence(
      story,
      completion,
      history,
      owner,
    );
    const claims: string[] = [];
    for (const claim of found.claims)
      if (await history.isAncestor(claim, doneRecordAdded)) claims.push(claim);
    return { ...found, claims };
  };
  const evidence = await evidenceOf(agent);
  if (evidence.claims.length === 0 || evidence.commits.length === 0)
    return {
      explanation:
        "Published execution history does not establish a complete claim and its attributed commits for this completion.",
    };
  const expected = agentNameOf(agent);
  const commits = [...evidence.commits];
  const claims = [...evidence.claims];
  const owningMerges = new Set(evidence.merges);
  for (const otherAgent of await publishedStoryAgents(
    story,
    completion,
    history,
  )) {
    if (agentNameOf(otherAgent) === expected) continue;
    const other = await evidenceOf(otherAgent);
    if (other.commits.length > 0 && other.claims.length === 0)
      return {
        explanation:
          "Published execution history is missing an earlier agent's claim, so the complete story cannot be attributed safely.",
      };
    commits.push(...other.commits);
    claims.push(...other.claims);
    for (const merge of other.merges) owningMerges.add(merge);
  }
  const beforeClaims = await Promise.all(
    claims.map(async (claim) =>
      (await runGit(["rev-parse", `${claim}^`], call)).stdout.trim(),
    ),
  );
  const storyStart =
    beforeClaims.length === 1
      ? (beforeClaims[0] ?? "")
      : (
          await runGit(["merge-base", "--octopus", ...beforeClaims], call)
        ).stdout.trim();
  if (storyStart === "")
    return {
      explanation:
        "Published execution history does not establish a complete claim and its attributed commits for this completion.",
    };
  return { commits, claims, storyStart, owningMerges, history };
}

// In published history order, count each owning merge's own edits as a story
// commit and keep its genuine conflicts as mixed work.
export async function publishedStoryAttribution(
  evidence: PublishedStoryCommitEvidence,
  head: string,
  call: GitCall,
): Promise<PublishedStoryAttribution | { explanation: string }> {
  const { commits, storyStart, owningMerges, history } = evidence;
  // A merge resolution is not attributable by the single-parent author rule.
  // Check owning merges after the execution claims; the completion, when a
  // merge, is one of them. Other stories' merges stay trunk's: restating the
  // story's commits through them isolates its changes or marks the file as
  // mixed.
  const merges = await history.mergesBetween(head, storyStart);
  const storyCommits = commits.map(({ commit }) => commit);
  const resolutions = new Map<string, string>();
  const edits = new Map<string, PublishedCommit>();
  for (const { commit: merge, parents } of merges) {
    const [first = "", second = ""] = parents;
    if (!owningMerges.has(merge)) continue;
    // Only the story's own merge must decompose against exactly two parents.
    if (parents.length !== 2)
      return {
        explanation:
          "Published execution history contains a merge whose story changes cannot be attributed safely.",
      };
    let automatic: ReturnType<typeof mergeTreeOutput>;
    try {
      automatic = mergeTreeOutput(
        (
          await runGit(
            ["merge-tree", "--write-tree", "--name-only", "-z", first, second],
            call,
          )
        ).stdout,
      );
    } catch (error) {
      if (call.signal?.aborted === true) throw error;
      // A conflicted merge exits 1 with a tree, possibly after driver output.
      automatic = gitExitedOne(error)
        ? mergeTreeOutput(error.stdout)
        : undefined;
    }
    if (automatic === undefined)
      return {
        explanation:
          "Published execution history contains a merge whose resolution evidence could not be read.",
      };
    const actual = (
      await runGit(["rev-parse", `${merge}^{tree}`], call)
    ).stdout.trim();
    if (automatic.tree === actual) continue;
    const resolved = (
      await runGit(
        ["diff", "--name-only", "--no-renames", "-z", automatic.tree, actual],
        call,
      )
    ).stdout
      .split("\0")
      .filter(Boolean);
    const { conflicts, edit } = await owningMergeEdits(
      merge,
      [first, second],
      automatic,
      resolved,
      storyCommits,
      call,
      history,
    );
    // The pre-claim tree includes neither writer's later contribution. Show
    // the whole resolved file from there, explicitly marked as mixed work.
    for (const file of conflicts) resolutions.set(file, storyStart);
    if (edit !== undefined) edits.set(merge, edit);
  }
  const byRevision = new Map(commits.map((commit) => [commit.commit, commit]));
  const ordered = await history.orderedAt(head);
  return {
    resolutions,
    commits: ordered.flatMap((revision) =>
      [edits.get(revision), byRevision.get(revision)].filter(
        (commit) => commit !== undefined,
      ),
    ),
  };
}
