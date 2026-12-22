// Rebuilds a workspace's unpublished claim on newer trunk: over an isolated
// workspace, or beside the other edits of a worktree admitting its own drafts.
import { git, pendingPaths, revParse } from "./publication-git.mjs";
import {
  claimPaths,
  indexPaths,
} from "./workspace-publication-claim-commit.mjs";
import {
  commitWorkspaceClaim,
  refuseHeldClaimPaths,
} from "./workspace-publication-claim.mjs";
import { isAncestor, stopped } from "./workspace-publication-ownership.mjs";

// The workspace stands at its claim, whose published starting point newer trunk
// `onto` contains.
const atClaim = async (workspace, claimSha, onto) =>
  (await revParse(workspace, "HEAD")) === claimSha &&
  (await isAncestor(workspace, `${claimSha}^`, onto));

// It stands there with nothing else pending.
export const isolatedClaim = async (workspace, claimSha, onto) =>
  (await atClaim(workspace, claimSha, onto)) &&
  (await git(workspace, "status", "--porcelain")).stdout === "";

// `request` is the claim to commit, its `startingRevision` the newer trunk;
// `claimSha` is the unpublished claim it replaces: an `isolatedClaim`, except
// in a worktree admitting its own drafts.
export async function rebuildClaim(request, claimSha) {
  if (request.draftsInWorkspace) return rebuildBesideEdits(request, claimSha);
  await git(request.workspace, "reset", "--hard", request.startingRevision);
  return commitWorkspaceClaim(request);
}

const moveBranch = ({ workspace, branch }, sha) =>
  git(workspace, "checkout", "-q", "-B", branch, sha);

// Leaves every other edit in place, staged or not. Git moves the branch only
// when no pending edit would be overwritten; any stop leaves the worktree at
// the claim it had, so that claim can resume.
async function rebuildBesideEdits(request, claimSha) {
  const { workspace, branch, startingRevision: onto } = request;
  if (!(await atClaim(workspace, claimSha, onto))) {
    const error = `${workspace} no longer stands at its claim ${claimSha} on trunk's history`;
    return stopped("unpublished", { recovery: { workspace, branch, error } });
  }
  const held = await refuseHeldClaimPaths(request);
  if (held) return held;
  const pending = await pendingPaths(workspace);
  // A draft that still differs from the claim is a pending edit Git would not
  // move past while the index holds the claim's text of that file.
  const drafts = (await claimPaths(workspace, claimSha)).filter((path) =>
    pending.includes(path),
  );
  let rebuilt;
  try {
    await indexPaths(workspace, `${claimSha}^`, drafts);
    await moveBranch(request, onto);
    rebuilt = await commitWorkspaceClaim(request);
  } finally {
    if (!rebuilt?.ok) {
      await indexPaths(workspace, claimSha, drafts);
      if ((await revParse(workspace, "HEAD")) !== claimSha)
        await moveBranch(request, claimSha);
    }
  }
  return rebuilt;
}
