// What changed between two revisions of a source's configured ref, by
// GitHub's own account, for the local authenticated read boundary's memo
// (`./pinnedMemo.ts`) to answer a read at the later revision from what it
// holds at the earlier one: GitHub's comparison lists the commits between
// and names every differing file. Each commit's own record
// (`./ghCommit.ts`) names every file it changed, against the first parent
// for a merge.
// Nothing else -- the ref's name, elapsed time, or identical text --
// establishes that a path is unchanged.

import { commitShaPattern } from "../src/authenticatedReadRules.ts";
import type { CommitRecord } from "./ghCommit.ts";
import { execGh, GhFailure, rateLimitStop } from "./ghRead.ts";

// GitHub's comparison status for a head that is, or descends from, its base.
const containing = new Set(["identical", "ahead"]);
const notContaining = new Set(["behind", "diverged"]);

// GitHub's comparison of `head` with `base` in `repository`, as `jq` picks
// from it, with at most `perPage` of the commits between listed; undefined
// when GitHub knows no such commit (`404`). Any other refusal is a failure,
// rate-limited as GitHub directs.
export async function comparisonViaGh(
  repository: string,
  { base, head }: { readonly base: string; readonly head: string },
  { perPage, jq }: { readonly perPage: number; readonly jq: string },
  signal: AbortSignal,
): Promise<string | undefined> {
  const answer = await execGh(
    [
      "api",
      `repos/${repository}/compare/${base}...${head}?per_page=${String(perPage)}`,
      "--jq",
      jq,
    ],
    signal,
  );
  if (answer.status === 404) return undefined;
  if (answer.failure || answer.status !== 200) {
    throw new GhFailure(answer.failure ?? { kind: "failed" });
  }
  return answer.body;
}

// At most this many commits between two revisions are read for their change
// lists; more establish nothing.
const commitsBetweenBound = 10;

// GitHub's comparison names at most this many files, so naming this many may
// not name every one.
const comparedFilesCap = 300;

// Every path touched from `base` to `head` -- each file the comparison or a
// commit between names, and the path it was renamed or copied from -- or
// null when GitHub's account establishes nothing: `head` does not descend
// from `base`, more commits lie between than the bound, or the comparison's
// or a commit's change list is not whole. A comparison GitHub does not
// answer as one is a failure, never a guess. `compare` defaults to GitHub's
// own comparison (`comparisonViaGh`).
export async function touchedBetweenViaGh(
  repository: string,
  between: { readonly base: string; readonly head: string },
  recordOf: (commit: string) => Promise<CommitRecord>,
  signal: AbortSignal,
  compare: typeof comparisonViaGh = comparisonViaGh,
): Promise<readonly string[] | null> {
  const answer = await compare(
    repository,
    between,
    {
      perPage: commitsBetweenBound,
      jq: ".status, .total_commits, .commits[].sha, .files[].filename, .files[].previous_filename",
    },
    signal,
  );
  if (answer === undefined) {
    throw new GhFailure({ kind: "no-commit" });
  }
  // One line per value; a file renamed or copied from none prints its
  // previous filename as an empty line.
  const [status = "", total = "", ...listed] = answer
    .replace(/\n$/, "")
    .split("\n");
  if (notContaining.has(status)) {
    return null;
  }
  if (!containing.has(status) || !/^\d+$/.test(total)) {
    throw new GhFailure({ kind: "failed" });
  }
  const count = Number(total);
  if (count > commitsBetweenBound) {
    return null;
  }
  // With every commit between listed, the lines after them are the files'
  // names, then the names they came from, one each.
  const commits = listed.slice(0, count);
  const named = listed.slice(count);
  if (
    !commits.every((commit) => commitShaPattern.test(commit)) ||
    named.length % 2 !== 0
  ) {
    throw new GhFailure({ kind: "failed" });
  }
  if (named.length / 2 >= comparedFilesCap) {
    return null;
  }
  const records = await Promise.all(commits.map(recordOf));
  if (records.some(({ whole }) => !whole)) {
    return null;
  }
  return [
    ...new Set([
      ...named.filter((path) => path !== ""),
      ...records.flatMap(({ files }) =>
        files.flatMap(({ filename, previousFilename }) =>
          previousFilename === null ? [filename] : [filename, previousFilename],
        ),
      ),
    ]),
  ];
}

// Whether a touched path is the memo entry `entry` or lies under it: a
// listing's entry is its directory with a trailing `/`, and a file is touched
// too when a path under it is, as when it became a directory.
export function touchedAt(touched: readonly string[], entry: string): boolean {
  const under = entry.endsWith("/") ? entry : `${entry}/`;
  return touched.some((path) => path === entry || path.startsWith(under));
}

// What `learn` answers, or null -- establishing nothing, so the read proceeds
// as without it -- when it fails, unless a rate limit stopped it (GitHub
// refused it, or held it back unasked: nothing learned, not nothing touched)
// or the request is over.
export async function unlessFailed<T>(
  signal: AbortSignal,
  learn: () => Promise<T>,
): Promise<T | null> {
  try {
    return await learn();
  } catch (error) {
    if (signal.aborted || rateLimitStop(error) !== undefined) {
      throw error;
    }
    return null;
  }
}
