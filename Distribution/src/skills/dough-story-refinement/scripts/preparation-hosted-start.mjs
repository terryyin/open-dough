// A preparation started on a cloud host: its announcement stands exactly on
// the published revision the launch verified, or the start is refused with
// the workspace and origin as they were. Every function is a no-op for a
// local start, whose request carries no `hosted`.
import {
  hostedClaim,
  hostedProblemFields,
  hostedRepositoryProblems,
  hostedRevisionMoved,
  hostedRevisions,
  hostedStartRefused,
  readHostedStart,
} from "../../dough-execute-plan/scripts/hosted-start.mjs";
import {
  git,
  revParse,
} from "../../dough-execute-plan/scripts/publication-git.mjs";
import { errorText, stop } from "./preparation-assignment-ownership.mjs";

const refused = ({ workspace }, problems, input) =>
  stop(hostedStartRefused, {
    workspace,
    ...hostedProblemFields(problems, input),
  });

// The request with its usable hosted start as `hosted` (`{ input }`, or
// `{ problems, missing }` when this hosted process was given none), or the
// stop for an input that is unusable or meant for another request or
// repository. `repository` is the checkout this start reads; without one, the
// workspace selection refuses the request itself.
export async function requestedHostedStart(request, repository, environment) {
  const hosted = readHostedStart(
    request.hostedStart,
    { ...request, workflow: "refinement" },
    environment,
  );
  if (!hosted) return { ok: true, request };
  if (hosted.missing) return { ok: true, request: { ...request, hosted } };
  if (hosted.problems) return refused(request, hosted.problems, hosted.input);
  let problems = [];
  try {
    if (repository)
      problems = await hostedRepositoryProblems(
        repository,
        request.remote,
        hosted.input,
      );
  } catch (error) {
    problems = [{ field: "repository", error: errorText(error) }];
  }
  if (problems.length > 0) return refused(request, problems, hosted.input);
  return { ok: true, request: { ...request, hosted } };
}

// The stop for a new announcement in a hosted process given no input.
export function refuseMissingInput(request) {
  return request.hosted?.missing
    ? refused(request, request.hosted.problems)
    : undefined;
}

// The stop for a target whose fetched tip `observed` is not the requested
// revision.
export function refuseMovedRevision(request, observed) {
  const requested = request.hosted?.input?.revision;
  if (requested === undefined || requested === observed) return undefined;
  return stop(hostedRevisionMoved, {
    workspace: request.workspace,
    ...hostedRevisions(requested, observed),
    error: `${request.remote}/${request.target} is at ${observed}, not the requested ${requested}; no preparation was announced`,
  });
}

// For the published assignment `own` this workspace holds: the revisions its
// hosted start recorded, or the stop for an input made for another start.
export async function contradictedClaim(request, own) {
  if (!request.hosted) return {};
  const { input } = request.hosted;
  const claim = await hostedClaim(request.workspace, own.allocation);
  const problems = ["revision", "launch"]
    .filter((field) => input && input[field] !== claim?.[field])
    .map((field) => ({
      field,
      error: `is ${input[field]}, but this workspace's assignment ${own.allocation} was started for ${claim?.[field] ?? "none"}`,
    }));
  if (problems.length > 0)
    return { refusal: refused(request, problems, input) };
  return {
    revisions: claim && hostedRevisions(claim.revision, claim.revision),
  };
}

// The unconfirmed announcement `found` as one this hosted start can push
// again unchanged, or undefined: the workspace still stands cleanly on it and
// it was made for this launch at the requested revision, still the tip `base`.
export async function resumableAnnouncement(request, found, base) {
  const input = request.hosted?.input;
  if (!input || found.state !== "unconfirmed" || base !== input.revision)
    return undefined;
  const { workspace } = request;
  const { allocation: sha, path, profile } = found.own;
  const claim = await hostedClaim(workspace, sha);
  if (claim?.revision !== base || claim.launch !== input.launch)
    return undefined;
  if ((await revParse(workspace, "HEAD")) !== sha) return undefined;
  if ((await git(workspace, "status", "--porcelain")).stdout !== "")
    return undefined;
  return { ok: true, agent: profile, announced: { path, sha } };
}

// `result` naming the requested and observed revisions of a hosted start,
// where the result does not already.
export function hostedReceipt(request, result) {
  const requested = request.hosted?.input?.revision;
  if (requested === undefined) return result;
  // An announcement, also one not yet confirmed, stands on that revision.
  const announced = result.ok || result.candidateSha;
  const observed = announced ? requested : result.fetched;
  return {
    requestedRevision: requested,
    ...(observed ? { observedRevision: observed } : {}),
    ...result,
  };
}

// Removes the clean workspace and branch this start created, or returns why
// they remain.
export async function removeCreatedWorkspace(
  { workspace },
  repository,
  selection,
) {
  try {
    await git(repository, "worktree", "remove", workspace);
    await git(
      repository,
      "update-ref",
      "-d",
      `refs/heads/${selection.branch}`,
      selection.startingRevision,
    );
    return undefined;
  } catch (error) {
    return { cleanupError: errorText(error) };
  }
}
