// @ts-check
// Builds a described repository history at a fixture layout.
import { cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { createBareFixtureRemote } from "../skills/dough-execute-plan/bare-remote-test-fixtures.mjs";
import { git } from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { importPublishedHistory } from "./repository-published-import.mjs";
import { writeRevisionFiles } from "./repository-revision-files.mjs";
import {
  commitDeclaredRevision,
  configureIdentity,
  declaredParents,
  integrationDeveloper,
  tagRevision,
} from "./repository-revision-commit.mjs";
import { materializeDescribedWorkspaces } from "./repository-workspace-materialize.mjs";

export { tagRevision } from "./repository-revision-commit.mjs";

/** @typedef {import("./repositoryTestData.mjs").RepositoryDescription} RepositoryDescription */
/** @typedef {import("./repositoryTestData.mjs").RepositoryRevision} RepositoryRevision */
/** @typedef {import("./repositoryTestData.mjs").GitPerson} GitPerson */
/** @typedef {import("./repository-revision-files.mjs").HarnessLayer} HarnessLayer */

/**
 * Where a history's repositories live: its bare origin, if it publishes to
 * one, its integration checkout, and its execution worktree, if the
 * description has a workspace.
 * @typedef {{ origin?: string, integration: string, execution: string }} RepositoryLayout
 */

/**
 * The layout of a fixture directory holding the whole history.
 * @param {string} fixture
 */
export const layout = (fixture) => ({
  origin: join(fixture, "remote.git"),
  integration: join(fixture, "integration"),
  execution: join(fixture, "execution"),
});

/**
 * How the harness sets the history up, beside what the description states:
 * whether `git init` copies Git's templates (an init without them has no
 * `info/` or hooks), and the harness layer its first commit also holds.
 * @typedef {{ gitTemplates: boolean, layer?: HarnessLayer | undefined }} BuildShape
 */

/**
 * A built history's published revisions, laid out like a fixture at
 * `directory`, that a build starts from instead of an empty repository.
 * @typedef {{
 *   directory: string,
 *   revisions: Record<string, string>,
 *   trunkSha: string,
 * }} Snapshot
 */

/**
 * Start the integration checkout and its origin: an independent copy of
 * `snapshot` with its own objects, refs, configuration, index and working
 * tree, whose remote names this layout's origin, or else a fresh repository
 * pair. Returns the commits the checkout already holds.
 * @param {RepositoryLayout} paths
 * @param {{ trunkBranch: string, checkoutIdentity: GitPerson }} facts
 * @param {boolean} gitTemplates
 * @param {Snapshot | undefined} snapshot
 */
async function startHistory(
  { origin, integration },
  { trunkBranch, checkoutIdentity },
  gitTemplates,
  snapshot,
) {
  if (snapshot) {
    const source = layout(snapshot.directory);
    cpSync(source.integration, integration, { recursive: true });
    if (origin) {
      cpSync(source.origin, origin, { recursive: true });
      await git(integration, "remote", "set-url", "origin", origin);
    }
    return {
      commits: new Map(Object.entries(snapshot.revisions)),
      trunkSha: snapshot.trunkSha,
    };
  }
  if (origin) await createBareFixtureRemote(origin, trunkBranch);
  await git(
    dirname(integration),
    "init",
    ...(gitTemplates ? [] : ["--template="]),
    "-b",
    trunkBranch,
    integration,
  );
  await git(integration, "config", "maintenance.auto", "false");
  await configureIdentity(integration, checkoutIdentity);
  if (origin) await git(integration, "remote", "add", "origin", origin);
  return {
    commits: /** @type {Map<string, string>} */ (new Map()),
    trunkSha: "",
  };
}

/**
 * Point each declared branch at its named commit. With a remote, push from the
 * checkout so the head arrives with its objects. Without a remote, put the
 * refs in the disposable checkout that will be packed into a bare origin.
 * @param {string} checkout
 * @param {Readonly<Record<string, string>>} revisions
 * @param {Readonly<Record<string, string>>} [branches]
 * @param {string} [remote]
 */
export async function placeDeclaredBranches(
  checkout,
  revisions,
  branches = {},
  remote,
) {
  for (const [branch, name] of Object.entries(branches)) {
    const ref = `refs/heads/${branch}`;
    const commit = revisions[name];
    if (remote)
      await git(
        checkout,
        "push",
        "--quiet",
        "--force",
        remote,
        `${commit}:${ref}`,
      );
    else await git(checkout, "update-ref", ref, commit);
  }
}

/**
 * The declared revision a checkout last fetched when a later one states
 * `fetched: false`: the revision before the first unfetched one.
 * @param {readonly RepositoryRevision[]} revisions
 */
export function lastFetchedRevision(revisions) {
  const unfetched = revisions.findIndex(({ fetched }) => fetched === false);
  return unfetched > 0 ? revisions[unfetched - 1]?.name : undefined;
}

/**
 * Hold a checkout and its tracked trunk at `commit`, behind its origin.
 * @param {string} checkout
 * @param {string} commit
 * @param {string} trunkBranch
 */
export async function keepCheckoutAt(checkout, commit, trunkBranch) {
  await git(checkout, "reset", "--quiet", "--hard", commit);
  await git(
    checkout,
    "update-ref",
    `refs/remotes/origin/${trunkBranch}`,
    commit,
  );
}

/**
 * Commit every described revision, with its tags, into a new integration
 * checkout, pushed to the bare origin when the layout has one, and its
 * execution worktree when the description has a workspace. An existing
 * integration directory's files are committed with the first revision. From
 * `snapshot`, which holds the description's leading revisions, only the
 * remaining revisions are committed.
 * @param {RepositoryLayout} paths
 * @param {RepositoryDescription} description
 * @param {BuildShape} shape
 * @param {Snapshot} [snapshot]
 */
export async function buildRepository(
  paths,
  {
    revisions,
    trunkBranch = "main",
    checkoutIdentity = integrationDeveloper,
    branches = {},
    ...description
  },
  { gitTemplates, layer },
  snapshot,
) {
  const { origin, integration } = paths;
  const facts = { trunkBranch, checkoutIdentity };
  const imported =
    origin && !snapshot && !layer && gitTemplates
      ? await importPublishedHistory({ origin, integration }, facts, revisions)
      : undefined;
  const started =
    imported ?? (await startHistory(paths, facts, gitTemplates, snapshot));
  const { commits } = started;
  let { trunkSha } = started;
  const hasGraph = revisions.some((revision) => revision.parents !== undefined);
  const graphTags = [];
  // Revision names are unique, so the started checkout holds exactly the
  // leading revisions it has commits for.
  for (const revision of revisions.slice(commits.size)) {
    if (commits.size === 0 && layer) writeRevisionFiles(integration, layer);
    trunkSha = await commitDeclaredRevision(
      integration,
      revision,
      checkoutIdentity,
      declaredParents(revision, commits),
    );
    const tags = await tagRevision(integration, revision);
    if (hasGraph) graphTags.push(...tags);
    else if (origin)
      await git(integration, "push", "--quiet", "origin", trunkBranch, ...tags);
    commits.set(revision.name, trunkSha);
  }
  if (!imported && hasGraph && origin)
    await git(
      integration,
      "push",
      "--quiet",
      "origin",
      trunkBranch,
      ...graphTags,
    );
  // An unfetched revision reaches the origin only; workspaces and local
  // state are placed on the checkout it kept.
  const lastFetched = lastFetchedRevision(revisions);
  if (origin && lastFetched !== undefined)
    await keepCheckoutAt(
      integration,
      /** @type {string} */ (commits.get(lastFetched)),
      trunkBranch,
    );
  const candidateSha = await materializeDescribedWorkspaces(
    paths,
    { revisions, trunkBranch, checkoutIdentity, ...description },
    commits,
    checkoutIdentity,
  );
  const branch = Object.keys(branches)[0];
  if (!origin && branch !== undefined)
    throw new Error(`Branch ${branch} needs an origin`);
  const namedRevisions = Object.fromEntries(commits);
  await placeDeclaredBranches(integration, namedRevisions, branches, "origin");
  return { revisions: namedRevisions, trunkSha, candidateSha };
}
