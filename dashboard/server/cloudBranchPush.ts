// The push that deletes one story branch from origin, and what origin answered
// when it kept the branch.
import { stripVTControlCharacters } from "node:util";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import { githubGitCredentials } from "./githubGitTransport.ts";
import { GitFailure, runGitUntilClosed, type GitCall } from "./gitRunner.ts";
import { branchRef } from "./verifiedBoardBranches.ts";

const answerLimit = 600;

// Deletes `branch` from origin while its head is still `head`, answering why it
// is still there when it did not. Closing leaves a push that has begun to its own
// bound, so its result is known.
export async function refusalOfDeletion(
  branch: string,
  head: string,
  call: GitCall,
): Promise<string | undefined> {
  call.signal?.throwIfAborted();
  const ref = branchRef(branch);
  try {
    await runGitUntilClosed(
      [
        ...githubGitCredentials,
        "push",
        "--porcelain",
        `--force-with-lease=${ref}:${head}`,
        "origin",
        `:${ref}`,
      ],
      { ...call, signal: AbortSignal.timeout(readWaitLimitMs) },
    );
    return undefined;
  } catch (error) {
    if (error instanceof GitFailure) return originAnswer(error);
    throw error;
  }
}

// Why the push failed, as one bounded line. Git ends a refused push with a
// line of its own that gives no reason. Origin's are the `remote:` lines, such
// as a hook's or a ruleset's, and the reason on the porcelain line of the ref,
// so Git's last line speaks only when origin gave neither.
function originAnswer({ stdout, stderr }: GitFailure): string {
  const said = stderr.split(/[\r\n]+/);
  const remote = shown(
    said.flatMap((line) => /^remote:(.*)$/.exec(line)?.[1] ?? []).join(" "),
  );
  const status = shown(/^!\t[^\t]*\t.*\((.*)\)$/m.exec(stdout)?.[1] ?? "");
  if (remote !== "")
    return status === "" ? cut(remote) : `${cut(remote)} (${cut(status)})`;
  const last = shown(said.findLast((line) => line.trim() !== "") ?? "");
  return cut(status || last || "Git got no answer.");
}

const cut = (text: string) =>
  text.length > answerLimit ? `${text.slice(0, answerLimit).trimEnd()}…` : text;

// Text another machine wrote, without its colours, control or invisible
// characters, and without the credentials an address or token in it may carry.
const shown = (text: string) =>
  stripVTControlCharacters(text)
    .replace(/\s+/g, " ")
    .replace(/\p{C}/gu, "")
    .replace(/(\w:\/\/)[^\s/@]*@/g, "$1")
    .replace(/\b(?:gh[a-z]_|github_pat_)\w+/g, "…")
    .trim();
