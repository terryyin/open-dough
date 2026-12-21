import { withdrawPublishedDrafts } from "./execution-admission-withdrawal.mjs";
import { git, isMainWorktree } from "./publication-git.mjs";
import { refreshDefaultCheckout } from "./maintain-default-checkout.mjs";
import { remoteOf } from "./workspace-publication-ownership.mjs";

// The supplied checkout is a default checkout when it is the repository's main
// worktree or is on the target branch. An unreadable one counts as a default
// checkout, so its refresh reports the failure. The owned workspace holding the
// admission's drafts never is one, even on the target branch.
async function isDefaultCheckout({ integration, target, draftsInWorkspace }) {
  if (draftsInWorkspace) return false;
  try {
    if (await isMainWorktree(integration)) return true;
    const branch = await git(integration, "branch", "--show-current");
    return branch.stdout.trim() === target;
  } catch {
    return true;
  }
}

// Startup reports a local refresh failure separately from remote acceptance.
export async function maintenance(request) {
  if (request.integration && !(await isDefaultCheckout(request)))
    return { result: "not applicable" };
  return refreshDefaultCheckout({
    checkout: request.integration,
    remote: remoteOf(request),
    integrationBranch: request.target,
  });
}

function outcome({ result, reason, error }) {
  return { result, ...(reason ? { reason } : {}), ...(error ? { error } : {}) };
}

function unresolved({ result }) {
  return result === "deferred" || result === "stopped";
}

// The start's local-refresh report: the latest outcome and its reason, plus
// an earlier distinct issue when the latest attempt also left the checkout
// unrefreshed. Checkout inventories stay out of the report; the decisions
// were made before this projection.
export function reportedMaintenance(latest, earlier) {
  const report = { maintenance: outcome(latest) };
  if (
    earlier &&
    earlier !== latest &&
    unresolved(earlier) &&
    unresolved(latest) &&
    (earlier.result !== latest.result || earlier.reason !== latest.reason)
  )
    report.earlierMaintenance = outcome(earlier);
  return report;
}

// The accepted start's local report: its refresh and, for an admission of
// drafts from a supplied checkout, what became of each published draft there.
// Withdrawal preserves the index; ordinary refresh still requires a clean
// checkout, so staged content and later source edits stay local.
export async function acceptedMaintenance(request, publishedSha, earlier) {
  let drafts;
  if (request.admit && !request.ownedDraft && request.integration) {
    try {
      drafts = await withdrawPublishedDrafts(request, publishedSha);
    } catch (error) {
      const failed = {
        result: "deferred",
        reason: "refresh-failed",
        error: error.stderr || error.message,
      };
      return reportedMaintenance(failed, earlier);
    }
  }
  return {
    ...drafts,
    ...reportedMaintenance(await maintenance(request), earlier),
  };
}
