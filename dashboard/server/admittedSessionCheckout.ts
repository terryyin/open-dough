import type { EstablishedSession } from "../src/agentLaunch.ts";
import { existingChanges } from "./executionCheckoutChanges.ts";
import { defaultGitOutputLimit, isAncestor } from "./gitRunner.ts";
import { localFolder } from "./localFolder.ts";
import { git } from "./startGit.ts";

// The default checkout can fast-forward while the separate claim checkout
// publishes the story. Use the actual launch base when it includes that claim
// and the original checkout history.
export async function sessionAfterAdmission(
  session: EstablishedSession,
  publishedSha: string | undefined,
  confirmedChanges: string | undefined,
): Promise<EstablishedSession | undefined> {
  const { workspace, startingRevision } = session;
  const folder = localFolder(workspace);
  const tip = await git(folder, ["rev-parse", "HEAD", "--abbrev-ref", "HEAD"]);
  const [head, branch] = tip.trim().split("\n");
  if (!head || branch !== session.branch) return undefined;
  if (session.role === "isolated")
    return head === publishedSha ? session : undefined;
  if (head === startingRevision) return session;
  if (!startingRevision || !publishedSha) return undefined;
  const call = { cwd: workspace, maxBuffer: defaultGitOutputLimit };
  const [preservesBase, includesClaim, changes] = await Promise.all([
    isAncestor(startingRevision, head, call),
    isAncestor(publishedSha, head, call),
    existingChanges(folder),
  ]);
  if (!preservesBase || !includesClaim) return undefined;
  if (changes !== undefined && changes.fingerprint !== confirmedChanges)
    return undefined;
  return { ...session, startingRevision: head };
}
