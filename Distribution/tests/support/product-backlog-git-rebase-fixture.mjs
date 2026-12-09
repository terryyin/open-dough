// Shared starting precondition for the rebase tests that stop on a genuine
// textual conflict: one real checkout whose `feature` branch cannot replay
// onto `dest` unaided, and the backlog lines its commits and its human
// resolution hold, so each case names the bytes it asserts on.
import { makeMe } from "./makeMe.mjs";
import {
  backlogOf,
  direction,
  linkedEntries,
} from "./product-backlog-fixture.mjs";
import {
  checkoutOf,
  commitBranch,
  commitOn,
} from "./product-backlog-git-fixture.mjs";

export const itemD = "- [Item D](seeds/D.md#d)";
export const destRenamedC = "- [Item C, dest renamed](seeds/C.md#c)";
export const featureRenamedC = "- [Item C, feature renamed](seeds/C.md#c)";
// A human decision that matches neither branch's own rename.
export const resolvedC = "- [Item C, resolved by hand](seeds/C.md#c)";

// Builds the starting shape these cases rebase: `main` holds the ancestor;
// `dest` is one further real commit on `main` (the destination being rebased
// onto); `feature` is a branch off the original ancestor with two further
// real commits — the first renames Item C incompatibly with `dest`'s own
// rename, so its replay must conflict, and the second adds an unrelated
// entry, so it can only reach `dest` by being replayed after the first is
// resolved. `feature` is left checked out, holding both commits, with nothing
// rebased yet.
export async function buildConflictingFeature(t) {
  const repo = await checkoutOf(
    t,
    makeMe.aRepository
      .withRevision("ancestor", {
        backlog: { queued: linkedEntries("C"), direction },
      })
      .please(),
  );
  commitBranch(repo, "dest", backlogOf([], [destRenamedC]), "dest renames C");
  repo.git(["checkout", "-q", "-b", "feature"]);
  commitOn(repo, backlogOf([], [featureRenamedC]), "feature renames C");
  commitOn(repo, backlogOf([], [featureRenamedC, itemD]), "feature adds D");
  return repo;
}
