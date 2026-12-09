import type { StartOrigin } from "./startOrigin.ts";
import { git, lines } from "./storyReviewWorktree.ts";

// A file's lines, by its word, with its sixth line as given.
export const sixth = (word: string, line = `${word} 5`) =>
  lines(word).replace(`${word} 5\n`, `${line}\n`);

// Whether Git merging two named parents conflicts: `merge-tree` exits 1; any
// other failure is not an answer.
export function declaredParentsConflict(
  origin: StartOrigin,
  first: string,
  second: string,
) {
  try {
    git(
      origin.project,
      "merge-tree",
      "--write-tree",
      origin.revision(first),
      origin.revision(second),
    );
    return false;
  } catch (error) {
    if ((error as { status?: number }).status === 1) return true;
    throw error;
  }
}

// Whether Git, merging the story merge's named `story` parent with trunk's
// `trunk changes` itself, conflicts.
export function parentsConflict(origin: StartOrigin, story: string) {
  return declaredParentsConflict(origin, story, "trunk changes");
}
