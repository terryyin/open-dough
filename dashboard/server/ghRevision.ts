// REST branch-head resolution for readers outside the shared Git check.

import { GhFailure, isNotFound, runGh } from "./ghRead.ts";
import { commitShaPattern } from "../src/authenticatedReadRules.ts";

function commitNamedBy(sha: string): string {
  const revision = sha.trim();
  if (!commitShaPattern.test(revision)) {
    throw new GhFailure({ kind: "no-commit" });
  }
  return revision;
}

// Which commit the published branch `branch` names now, or undefined when
// no such branch is published (GitHub's `404`). Only the exact branch head is
// asked for: a tag or commit spelled like the branch is never taken for it.
export async function resolveBranchHeadViaGh(
  repository: string,
  branch: string,
  signal: AbortSignal,
): Promise<string | undefined> {
  const encoded = branch.split("/").map(encodeURIComponent).join("/");
  try {
    return commitNamedBy(
      await runGh(
        [
          "api",
          `repos/${repository}/git/ref/heads/${encoded}`,
          "--jq",
          ".object.sha",
        ],
        signal,
      ),
    );
  } catch (error) {
    if (isNotFound(error)) {
      return undefined;
    }
    throw error;
  }
}
