// @ts-check
// A fresh published history is fixture arrangement, not the act of publishing
// under test. Git's native bulk importer writes real commits, tags and
// objects in one process; a normal independent local clone supplies the
// checkout. Worktree suffixes, snapshots, and index-filtered histories still
// use the ordinary Git checkout builder.
import { readFileSync, rmSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import {
  execWithInput,
  git,
} from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { createBareFixtureRemote } from "../skills/dough-execute-plan/bare-remote-test-fixtures.mjs";
import {
  identityReader,
  importMessage,
  quotedPath,
} from "./repository-import-commit.mjs";
import { revisionCommitDetails } from "./repository-revision-commit.mjs";
import {
  renderRevisionFiles,
  revisionExecutables,
} from "./repository-revision-files.mjs";

/** @typedef {import("./repositoryTestData.mjs").RepositoryRevision} RepositoryRevision */
/** @typedef {import("./repositoryTestData.mjs").GitPerson} GitPerson */
/** @typedef {{ files: Record<string, string | Buffer>, executables: ReadonlySet<string> }} RevisionTree */
/** @typedef {{ revision: RepositoryRevision, tree: RevisionTree, mark: number, parents: number[] }} ImportRevision */

// These files can change which paths/bytes git add commits. Only an ordinary
// index can determine their effects; do not double that behavior here.
const usesIndexRules = (/** @type {string} */ file) =>
  file
    .split("/")
    .some((part) =>
      [".gitignore", ".gitattributes", ".gitmodules", ".git"].includes(part),
    );

/** Render the exact first-parent trees and executable modes; return no bulk
 * input when a history really needs to pass through Git's worktree/index.
 * @param {readonly RepositoryRevision[]} revisions
 * @returns {ImportRevision[] | undefined}
 */
function publishedTrees(revisions) {
  /** @type {Map<string, ImportRevision>} */
  const named = new Map();
  const tags = new Set();
  for (const revision of revisions) {
    if (!(revision.message ?? revision.name).trim()) return undefined;
    for (const tag of [
      ...(revision.tags ?? []),
      ...(revision.release ? [`v${revision.release.version}`] : []),
    ]) {
      if (tags.has(tag)) return undefined;
      tags.add(tag);
    }
    const parentNames = revision.parents ?? [...named.keys()].slice(-1);
    const parents = parentNames.map((name) => {
      const parent = named.get(name);
      if (!parent)
        throw new Error(`Unknown parent ${name} for ${revision.name}`);
      return parent;
    });
    const start = parents[0]?.tree;
    const files = renderRevisionFiles(start?.files ?? {}, revision);
    if (
      Object.keys(files).some((file) => {
        if (usesIndexRules(file)) return true;
        for (
          let parent = posix.dirname(file);
          parent !== ".";
          parent = posix.dirname(parent)
        )
          if (Object.hasOwn(files, parent)) return true;
        return false;
      })
    )
      return undefined;
    const executables = new Set(
      [...(start?.executables ?? [])].filter((path) =>
        Object.hasOwn(files, path),
      ),
    );
    for (const path of revisionExecutables(files, revision)) {
      if (!Object.hasOwn(files, path)) return undefined;
      executables.add(path);
    }
    named.set(revision.name, {
      revision,
      tree: { files, executables },
      mark: named.size + 1,
      parents: parents.map(({ mark }) => mark),
    });
  }
  const trees = [...named.values()];
  // The old graph builder only pushes final trunk and tags. A side object
  // those refs cannot reach must remain local until a later branch push.
  const reachable = new Set();
  const visit = (/** @type {number} */ mark) => {
    if (reachable.has(mark)) return;
    reachable.add(mark);
    const tree = trees[mark - 1];
    if (!tree) throw new Error(`Unknown imported revision mark ${mark}`);
    for (const parent of tree.parents) visit(parent);
  };
  visit(trees.length);
  for (const { revision, mark } of trees)
    if (revision.release || revision.tags?.length) visit(mark);
  return reachable.size === trees.length ? trees : undefined;
}

/** @param {string} origin
 * @param {string} branch
 * @param {GitPerson} checkoutIdentity
 * @param {ImportRevision[]} revisions
 */
async function importRevisions(origin, branch, checkoutIdentity, revisions) {
  /** @type {Buffer[]} */
  const chunks = [];
  const line = (/** @type {string} */ value) =>
    chunks.push(Buffer.from(`${value}\n`));
  const data = (/** @type {string | Buffer} */ value) => {
    const bytes = Buffer.from(value);
    line(`data ${bytes.length}`);
    chunks.push(bytes, Buffer.from("\n"));
  };
  const identity = identityReader(origin);
  for (const { revision, tree, mark, parents } of revisions) {
    const { message, env } = revisionCommitDetails(revision, checkoutIdentity);
    const { author, committer } = await identity(env);
    line(`commit refs/heads/${branch}`);
    line(`mark :${mark}`);
    line(`author ${author}`);
    line(`committer ${committer}`);
    data(await importMessage(origin, message, revision));
    if (parents.length) {
      line(`from :${parents[0]}`);
      for (const parent of parents.slice(1)) line(`merge :${parent}`);
    }
    line("deleteall");
    for (const [path, content] of Object.entries(tree.files)) {
      const mode = tree.executables.has(path) ? "100755" : "100644";
      line(`M ${mode} inline ${quotedPath(path)}`);
      data(content);
    }
    line("");
    for (const tag of revision.tags ?? []) {
      line(`reset refs/tags/${tag}`);
      line(`from :${mark}`);
      line("");
    }
    if (revision.release) {
      const tag = `v${revision.release.version}`;
      const { env: tagEnv } = revisionCommitDetails(
        {
          committer: {
            name: process.env.GIT_COMMITTER_NAME ?? checkoutIdentity.name,
            email: process.env.GIT_COMMITTER_EMAIL ?? checkoutIdentity.email,
            date: revision.release.taggedAt,
          },
        },
        checkoutIdentity,
      );
      line(`tag ${tag}`);
      line(`from :${mark}`);
      line(`tagger ${(await identity(tagEnv)).committer}`);
      data(`${tag}\n`);
    }
  }
  line("done");
  const marksFile = join(dirname(origin), "import-marks");
  await execWithInput(
    "git",
    ["fast-import", "--quiet", "--done", `--export-marks=${marksFile}`],
    { cwd: origin },
    Buffer.concat(chunks),
  );
  const marks = new Map(
    readFileSync(marksFile, "utf8")
      .trim()
      .split("\n")
      .map((row) => {
        const [mark, sha] = row.split(" ");
        return [mark, sha];
      }),
  );
  rmSync(marksFile);
  return new Map(
    revisions.map(({ revision, mark }) => {
      const sha = marks.get(`:${mark}`);
      if (!sha) throw new Error(`Git did not import ${revision.name}`);
      return [revision.name, sha];
    }),
  );
}

/** Fresh published history, or undefined if this history needs the index.
 * @param {{ origin: string, integration: string }} paths
 * @param {{ trunkBranch: string, checkoutIdentity: GitPerson }} facts
 * @param {readonly RepositoryRevision[]} revisions
 */
export async function importPublishedHistory(
  { origin, integration },
  { trunkBranch, checkoutIdentity },
  revisions,
) {
  const trees = publishedTrees(revisions);
  if (!trees) return undefined;
  await createBareFixtureRemote(origin, trunkBranch);
  const commits = await importRevisions(
    origin,
    trunkBranch,
    checkoutIdentity,
    trees,
  );
  await git(
    dirname(integration),
    "clone",
    "--quiet",
    "--local",
    "--no-hardlinks",
    "--config",
    "maintenance.auto=false",
    "--config",
    `user.name=${checkoutIdentity.name}`,
    "--config",
    `user.email=${checkoutIdentity.email}`,
    origin,
    integration,
  );
  // A fixture starts with an authorized remote, not an upstream branch or
  // an origin/HEAD alias. Keep those starting refs/config as before.
  await git(
    integration,
    "symbolic-ref",
    "--delete",
    "refs/remotes/origin/HEAD",
  );
  await git(integration, "config", "--remove-section", `branch.${trunkBranch}`);
  const trunkSha = /** @type {string} */ (
    commits.get(revisions.at(-1)?.name ?? "")
  );
  return { commits, trunkSha };
}
