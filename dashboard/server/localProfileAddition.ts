import type { PublishedSource } from "../src/publishedSource.ts";
import type { CommitAccount } from "./ghCommit.ts";
import { runGit } from "./gitRunner.ts";
import {
  localRecordGitCall,
  PinnedRecordFailure,
} from "./localPinnedRecords.ts";

type Allocation = {
  readonly commit: string;
  readonly committerName: string | null;
  readonly committedAt: string;
};

export type ProfileAddition = (Allocation & CommitAccount) | null;

// Full diffs keep both sides of a rename visible when the history is
// selected by the new path. An allocation continues through modifications.
export async function profileAdditionAt(
  source: PublishedSource,
  revision: string,
  path: string,
  signal: AbortSignal,
): Promise<Allocation | null> {
  try {
    const { stdout, stderr } = await runGit(
      [
        "--literal-pathspecs",
        "log",
        "-M",
        "--full-diff",
        "--name-status",
        "--no-show-signature",
        "-z",
        "--format=tformat:%x00%H%x00%cn%x00%cI",
        revision,
        "--",
        path,
      ],
      localRecordGitCall(source, signal),
    );
    signal.throwIfAborted();
    if (stderr !== "") throw new PinnedRecordFailure("unavailable");
    return allocationIn(stdout, path);
  } catch {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable");
  }
}

function allocationIn(history: string, path: string): Allocation | null {
  const fields = history.split("\0")[Symbol.iterator]();
  const next = () => fields.next().value ?? "";
  // Each commit starts with an empty field, then its metadata and diff rows.
  next();
  for (let commit = next(); commit !== ""; commit = next()) {
    const name = next();
    const date = next();
    let change;
    for (let status = next().trim(); status !== ""; status = next().trim()) {
      const first = next();
      const second = /^[RC]/.test(status) ? next() : undefined;
      if (path === first || path === second) change = status;
    }
    if (change === "A") {
      return {
        commit,
        committerName: name.trim() || null,
        committedAt: new Date(date).toISOString(),
      };
    }
    if (change !== "M") return null;
  }
  return null;
}
