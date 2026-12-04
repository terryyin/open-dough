// Parent-validated completion evidence for a Trunk Mode final closure whose
// whole change the published GitHub Actions push trigger excludes. GitHub
// starts no run for such a push, so the selected workflow's current
// successful push attempt for the closure's direct parent on the target
// stands in, recorded with its own provenance. Anything this cannot prove
// returns null and leaves the closure on its exact path:
// - a custom CI adapter, a numeric workflow selector, or a workflow the
//   narrow policy reader does not support;
// - a merge or root closure, an empty change, or any changed path the push
//   trigger does not exclude (renames count at both endpoints);
// - any listed push run at the closure itself (exact evidence wins);
// - a parent without a push run of the selected workflow on the target, or
//   whose current attempt is not a completed success of that run.
// A parent push run on the target proves the parent was itself a pushed tip,
// so the push that published the closure carried only the closure.
import { currentAttemptIneligibility } from "../../dough-execute-plan/scripts/ci-integrated-state-policy.mjs";
import { createGitHubActions } from "../../dough-execute-plan/scripts/ci-github-actions.mjs";
import { readCiConfiguration } from "../../dough-execute-plan/scripts/ci-project-configuration.mjs";
import {
  exclusionDiffBasis,
  publishedPushExclusion,
} from "../../dough-execute-plan/scripts/ci-published-exclusion.mjs";
import { targetBranchName } from "../../dough-execute-plan/scripts/publication-git.mjs";

const historyLimit = 100;

async function validatedParent({ repo, branch, workflow, sha, parent }) {
  const github = createGitHubActions({ repo, workflow });
  const runs = await github.listRuns({ branch, limit: historyLimit });
  const pushes = runs.filter(
    (run) => run.event === "push" && run.headBranch === branch,
  );
  if (pushes.some((run) => run.headSha?.toLowerCase() === sha)) return null;
  const run = pushes.find((each) => each.headSha?.toLowerCase() === parent);
  if (!run) return null;
  const selected = await github.workflow();
  const current = await github.viewCurrentRun(run.databaseId);
  const facts = {
    ...current,
    check: current.workflowId === selected.id ? workflow : undefined,
    context: current.event,
  };
  const policy = { check: workflow, context: "push" };
  if (currentAttemptIneligibility(run, parent, facts, { branch, policy }))
    return null;
  return {
    sha: parent,
    branch,
    workflow,
    event: "push",
    runId: current.databaseId,
    attempt: current.attempt,
    url: current.url,
  };
}

// The `excluded_closure_parent` evidence for accepted closure `sha`, or null.
export async function parentValidatedExclusion({
  inspection,
  sha,
  repo,
  targetRef,
  root,
}) {
  try {
    const { adapter, workflow } = readCiConfiguration(root);
    if (adapter || /^\d+$/.test(workflow)) return null;
    const accepted = sha.toLowerCase();
    const workflowPath = `.github/workflows/${workflow}`;
    const range = await publishedPushExclusion(
      inspection,
      accepted,
      workflowPath,
    );
    if (!range) return null;
    const branch = targetBranchName(targetRef);
    const parent = await validatedParent({
      repo,
      branch,
      workflow,
      sha: accepted,
      parent: range.parent,
    });
    if (!parent) return null;
    return {
      source: "excluded_closure_parent",
      accepted: { sha: accepted, branch },
      parent,
      exclusion: {
        workflow: workflowPath,
        pathsIgnore: range.pathsIgnore,
        paths: range.paths,
        basis: exclusionDiffBasis,
      },
    };
  } catch {
    // Unreadable policy, range or provider evidence fails closed.
    return null;
  }
}
