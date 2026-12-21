// Commit the Taken claim in the owned execution workspace: a queued entry's
// Take, or an admission that also carries the accepted story's reconciled
// canonical content. An agent's claim adds its profile, is authored by the
// agent, and credits the committing developer. Publication of that SHA is a
// separate step.
import { dirname, join } from "node:path";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { agentIdentity } from "../../dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { renderAgentProfile } from "../../dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { applyToBacklog } from "../../dough-product-backlog/scripts/product-backlog-store.mjs";
import {
  admitEntry,
  takeEntry,
} from "../../dough-product-backlog/scripts/product-backlog-take.mjs";
import { hostedLaunchLine } from "./hosted-start.mjs";
import { git, pendingPaths, revParse } from "./publication-git.mjs";
import { commitOnly } from "./workspace-publication-claim-commit.mjs";
import {
  claimCommitMessage,
  pathOf,
  remoteRef,
  stopped,
  trailers,
} from "./workspace-publication-ownership.mjs";
import {
  configureAgentAuthorship,
  creditDeveloper,
  DeveloperIdentityRefused,
} from "./workspace-agent-authorship.mjs";

function agentProfileOf(request, file) {
  const identity = agentIdentity(request.agent.name);
  return { identity, profile: join(dirname(file), identity.path) };
}

// The agent's profile beside the backlog. Trunk Mode names remote trunk as its
// branch context; Story Branch Mode names the owned branch.
function agentProfileText(request) {
  const { agent } = request;
  return renderAgentProfile({
    name: agent.name,
    identity: request.identity,
    mode: request.mode,
    branch: request.mode === "trunk" ? remoteRef(request) : request.branch,
    host: agent.host,
    model: agent.model,
  });
}

// Writes the claim's files in the workspace, and can put back what each one
// replaced when no claim is committed.
function claimFiles(workspace) {
  const replaced = new Map();
  const replacing = (path) => {
    const file = join(workspace, path);
    if (!replaced.has(file))
      replaced.set(file, existsSync(file) ? readFileSync(file) : undefined);
    return file;
  };
  return {
    replacing,
    write(path, content) {
      const file = replacing(path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    },
    putBack() {
      for (const [file, bytes] of replaced)
        if (bytes === undefined) rmSync(file, { force: true });
        else writeFileSync(file, bytes);
    },
  };
}

// Writes the claim's content in the workspace: an admission's files, the Taken
// entry and the agent's profile. A pending draft's working copy stays as it is.
// Returns the files a claim commit holds, or nothing when the backlog already
// lists the claim.
async function writeClaim(request, files, agentProfile) {
  const { workspace, identity, admission } = request;
  const file = pathOf(request);
  const admitted = admission?.files ?? [];
  const pending = await pendingPaths(workspace);
  // Admitted content lands before the entry, whose home and plan must resolve.
  for (const { path, content } of admitted)
    if (!pending.includes(path)) files.write(path, content);
  let outcome;
  await applyToBacklog(files.replacing(file), (source) => {
    const entryRequest = {
      identity,
      ...(request.plan === undefined ? {} : { plan: request.plan }),
      backlogDirectory: dirname(join(workspace, file)),
    };
    // A queued story admitted with its one-shot edits moves its entry.
    outcome =
      admission && !admission.queued
        ? admitEntry(source, {
            ...entryRequest,
            title: admission.title,
            href: admission.href,
          })
        : takeEntry(source, entryRequest);
    return outcome.source;
  });
  if (outcome.result === "unchanged") return undefined;
  if (!agentProfile) return [...admitted, { path: file }];
  const { profile } = agentProfile;
  files.write(profile, agentProfileText(request));
  return [...admitted, { path: profile }, { path: file }];
}

// Refuses, before anything changes, a workspace admitting its own drafts while
// it holds an edit to a path the claim writes besides those drafts: committing
// that path would publish the edit or lose it.
export async function refuseHeldClaimPaths(request) {
  if (!request.draftsInWorkspace || request.retained) return undefined;
  const { workspace, branch, agent } = request;
  const file = pathOf(request);
  const written = [file, agent && agentProfileOf(request, file).profile];
  const held = (await pendingPaths(workspace)).filter((path) =>
    written.includes(path),
  );
  if (held.length === 0) return undefined;
  const error = `the claim writes ${held.join(" and ")}, which ${workspace} holds a pending edit to`;
  return stopped("setup-failed", { recovery: { workspace, branch, error } });
}

// Commits the claim's own paths in a workspace holding no change, or one
// admitting its own drafts (`draftsInWorkspace`), whose drafts and other edits
// stay as they are while the drafts' reconciled content is committed. Without a
// commit, the workspace's files are as they were.
export async function commitWorkspaceClaim(request) {
  const { workspace, identity, publisherId, startingRevision } = request;
  const file = pathOf(request);
  const message = (await git(workspace, "log", "-1", "--format=%B")).stdout;
  const owned = trailers(message);
  const head = await revParse(workspace, "HEAD");
  if (
    head !== startingRevision &&
    owned.publisher === publisherId &&
    owned.identity === identity
  ) {
    return { ok: true, candidateSha: head, committed: false };
  }
  const edited =
    !request.draftsInWorkspace &&
    (await git(workspace, "status", "--porcelain")).stdout !== "";
  if (head !== startingRevision || edited) {
    return stopped("setup-failed", {
      recovery: {
        workspace,
        branch: request.branch,
        error: "claim workspace has unpublished commits or pending changes",
      },
    });
  }
  // The agent was chosen on this starting revision, so its profile is free.
  const agentProfile = request.agent && agentProfileOf(request, file);
  let claimMessage = claimCommitMessage(
    identity,
    publisherId,
    Boolean(request.admission),
  );
  if (request.hosted) claimMessage += hostedLaunchLine(request.hosted.input);
  // An agent's Take credits the developer committing it, or changes nothing.
  if (agentProfile) {
    try {
      claimMessage = await creditDeveloper(
        workspace,
        claimMessage,
        agentProfile.identity,
      );
    } catch (error) {
      if (!(error instanceof DeveloperIdentityRefused)) throw error;
      return stopped("developer-identity-refused", {
        workspace,
        branch: request.branch,
        error: error.message,
      });
    }
  }
  const files = claimFiles(workspace);
  let committed = false;
  try {
    const claimed = await writeClaim(request, files, agentProfile);
    if (!claimed)
      return stopped("unchanged", { workspace, branch: request.branch });
    const authorArgs = [];
    if (agentProfile) {
      await configureAgentAuthorship(workspace, agentProfile.identity);
      // The agent authors the Take commit even where workspace authorship
      // could not be configured.
      const { agent, email } = agentProfile.identity;
      authorArgs.push(`--author=${agent} <${email}>`);
    }
    await commitOnly(workspace, claimed, [...authorArgs, "-m", claimMessage]);
    committed = true;
    // The workspace's own index follows the claim on the claim's paths only.
    const paths = claimed.map(({ path }) => path);
    await git(workspace, "reset", "-q", "--", ...paths);
  } finally {
    if (!committed) files.putBack();
  }
  return {
    ok: true,
    candidateSha: await revParse(workspace, "HEAD"),
    committed: true,
  };
}
