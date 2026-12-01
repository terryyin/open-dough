import type { ListedCommit } from "./baseCiNearest.ts";
import { runGit, type GitCall } from "./gitRunner.ts";

export async function firstParentChain(
  start: string,
  call: GitCall,
  limit: number,
): Promise<string[]> {
  return (
    await runGit(
      [
        "rev-list",
        "--first-parent",
        ...(limit === Infinity ? [] : [`--max-count=${String(limit)}`]),
        start,
      ],
      call,
    )
  ).stdout
    .trim()
    .split("\n")
    .filter(Boolean);
}

export async function revisionSubject(
  sha: string,
  call: GitCall,
): Promise<string> {
  try {
    const subject = (
      await runGit(["log", "-1", "--format=%s", sha], call)
    ).stdout.trim();
    return subject === "" ? "(no subject)" : subject;
  } catch {
    return "(no subject)";
  }
}

// The first-parent history of `pin`, newest first, at most `limit` commits,
// each with its actual parent IDs and subject, in the shape a CI judgment
// lists (`./baseCiNearest.ts`).
export async function firstParentHistory(
  pin: string,
  call: GitCall,
  limit: number,
): Promise<ListedCommit[]> {
  return (
    await runGit(
      [
        "log",
        "--first-parent",
        `--max-count=${String(limit)}`,
        "--format=%H%x00%P%x00%s",
        pin,
        "--",
      ],
      call,
    )
  ).stdout
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha = "", parents = "", subject = ""] = line.split("\0");
      return {
        sha,
        commit: { message: subject },
        parents: parents
          .split(" ")
          .filter(Boolean)
          .map((parent) => ({ sha: parent })),
      };
    });
}
