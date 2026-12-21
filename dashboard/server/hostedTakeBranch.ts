// Which branch the Take that one hosted launch made works on, read from local
// history at a confirmed trunk revision. An unreadable history rejects; it
// never reads as an answer.
import path from "node:path";
import { trailers } from "../../Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import {
  parseAgentProfileFile,
  profileAgentName,
} from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  recordedStoryBranch,
  type ParsedStoryProfile,
} from "./branchReachability.ts";
import { runGit, type GitCall } from "./gitRunner.ts";
import { agentProfileDirectoryOf } from "./recordsBesideBacklog.ts";

export type HostedExecution = {
  // The launch id its Take carries, the story and the trunk revision it was
  // started from.
  readonly launch: string;
  readonly identity: string;
  readonly from: string;
};

// The Takes of this launch after `from`: the commits whose own trailers name
// both the launch and its story.
async function takesOf(
  { launch, identity, from }: HostedExecution,
  revision: string,
  call: GitCall,
): Promise<readonly string[]> {
  const { stdout } = await runGit(
    [
      "log",
      "-z",
      "--format=%H%n%(trailers:key=Hosted-Launch,valueonly)%x01%B",
      "--fixed-strings",
      `--grep=Hosted-Launch: ${launch}`,
      `${from}..${revision}`,
    ],
    call,
  );
  return stdout.split("\0").flatMap((commit) => {
    const [named = "", message = ""] = commit.split("\u0001");
    const [sha = "", ...launches] = named.trim().split("\n");
    return launches.length === 1 &&
      launches[0] === launch &&
      trailers(message).identity === identity
      ? [sha]
      : [];
  });
}

// The story branch the launch's one Take names in the agent profile it adds,
// or undefined when trunk does not settle it. The project's own trunk is
// never a story branch.
export async function hostedTakeBranch(
  source: PublishedSource,
  execution: HostedExecution,
  revision: string,
  call: GitCall,
): Promise<string | undefined> {
  const [take, ...otherTakes] = await takesOf(execution, revision, call);
  if (take === undefined || otherTakes.length > 0) return undefined;
  const { stdout } = await runGit(
    [
      "diff-tree",
      "-r",
      "-z",
      "--no-commit-id",
      "--no-renames",
      "--name-only",
      "--diff-filter=A",
      take,
      "--",
      `${agentProfileDirectoryOf(source)}/`,
    ],
    call,
  );
  const [profile, ...others] = stdout
    .split("\0")
    .filter(
      (file) => profileAgentName(path.posix.basename(file)) !== undefined,
    );
  if (profile === undefined || others.length > 0) return undefined;
  const text = await runGit(["cat-file", "blob", `${take}:${profile}`], call);
  const read = parseAgentProfileFile(
    path.posix.basename(profile),
    text.stdout,
  ) as ParsedStoryProfile;
  if (
    !read.ok ||
    read.profile?.identity !== execution.identity ||
    read.profile.activity !== "execution"
  )
    return undefined;
  const branch = recordedStoryBranch(read.profile);
  return branch === source.ref ? undefined : branch;
}
