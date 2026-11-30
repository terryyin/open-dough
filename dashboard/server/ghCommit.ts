// The GitHub account matched to the commit that added a profile allocation.
// The answer is remembered by commit in `./commitRecordRead.ts`.

import { GhFailure, parsedJson, runGh } from "./ghRead.ts";
import { usableAvatarSource } from "./avatarImages.ts";

export type CommitAccount = {
  readonly login: string | null;
  readonly avatar: string | null;
};

// A GitHub login as GitHub spells one.
const loginPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\[bot\])?$/;

// The account in GitHub's answer for `commit`. An answer for
// another commit, or not shaped like a commit, is not read.
export async function commitViaGh(
  repository: string,
  commit: string,
  signal: AbortSignal,
): Promise<CommitAccount> {
  const answer = parsedJson(
    await runGh(["api", `repos/${repository}/commits/${commit}`], signal),
  ) as {
    sha?: unknown;
    committer?: { login?: unknown; avatar_url?: unknown } | null;
    files?: unknown;
  } | null;
  if (answer?.sha !== commit || !Array.isArray(answer.files)) {
    throw new GhFailure({ kind: "no-commit" });
  }
  const login = answer.committer?.login;
  const matched = typeof login === "string" && loginPattern.test(login);
  return {
    login: matched ? login : null,
    avatar: matched ? usableAvatarSource(answer.committer?.avatar_url) : null,
  };
}
