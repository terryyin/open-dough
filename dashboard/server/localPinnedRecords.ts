import { stat } from "node:fs/promises";
import type { PublishedSource } from "../src/publishedSource.ts";
import { usableCommitterDate } from "./committerDate.ts";
import { runGit } from "./gitRunner.ts";
import { regularFilesInTreeDirectory, textAtTree } from "./gitTreeFiles.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";

export class PinnedRecordFailure extends Error {
  constructor(
    readonly kind: "absent" | "unavailable" | "no-commit",
    readonly recovery?: "transient",
  ) {
    super(
      {
        absent: "Published record not found.",
        unavailable: "Published record could not be read from local Git.",
        "no-commit": "Local Git history does not name a commit.",
      }[kind],
    );
  }
}

export function isMissingPinnedRecord(error: unknown): boolean {
  return error instanceof PinnedRecordFailure && error.kind === "absent";
}

export function localRecordGitCall(
  source: PublishedSource,
  signal: AbortSignal,
) {
  return {
    cwd: reviewRepositoryPath(source),
    signal,
    maxBuffer: 64 * 1024 * 1024,
    env: { GIT_NO_LAZY_FETCH: "1" },
  };
}

// Intent may read a revision before the Board has fetched it. An unreadable
// local repository or object is still a failure.
export async function hasLocalRecordRevision(
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<boolean> {
  const call = localRecordGitCall(source, signal);
  try {
    await stat(call.cwd);
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return false;
    throw new PinnedRecordFailure("unavailable");
  }
  try {
    const { stdout, stderr } = await runGit(
      ["cat-file", "--batch-check=%(objecttype)"],
      {
        ...call,
        input: `${revision}\n`,
      },
    );
    if (stderr === "" && stdout.trim() === "commit") return true;
    if (stderr === "" && stdout.trim() === `${revision} missing`) return false;
  } catch {
    signal.throwIfAborted();
  }
  throw new PinnedRecordFailure("unavailable");
}

export async function recordTextAt(
  source: PublishedSource,
  revision: string,
  path: string,
  signal: AbortSignal,
): Promise<string> {
  const read = await textAtTree(
    reviewRepositoryPath(source),
    revision,
    path,
    signal,
  );
  signal.throwIfAborted();
  if (read.kind !== "text") throw new PinnedRecordFailure(read.kind);
  return read.text;
}

export async function recordDirectoryAt(
  source: PublishedSource,
  revision: string,
  directory: string,
  signal: AbortSignal,
) {
  try {
    return await regularFilesInTreeDirectory(
      revision,
      directory,
      localRecordGitCall(source, signal),
    );
  } catch {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable");
  }
}

export async function recordLastCommitAt(
  source: PublishedSource,
  revision: string,
  path: string,
  signal: AbortSignal,
): Promise<string> {
  let committed: string | null;
  try {
    const { stdout, stderr } = await runGit(
      [
        "--literal-pathspecs",
        "log",
        "-1",
        "--format=%cI",
        revision,
        "--",
        path,
      ],
      localRecordGitCall(source, signal),
    );
    if (stderr !== "") throw new PinnedRecordFailure("unavailable");
    committed = stdout === "" ? null : usableCommitterDate(stdout.trim());
    if (stdout !== "" && committed === null)
      throw new PinnedRecordFailure("unavailable");
  } catch {
    signal.throwIfAborted();
    throw new PinnedRecordFailure("unavailable");
  }
  signal.throwIfAborted();
  if (committed === null) throw new PinnedRecordFailure("no-commit");
  return committed;
}
