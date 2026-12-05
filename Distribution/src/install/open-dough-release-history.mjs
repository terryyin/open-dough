// @ts-check
// The Git evidence of real delivery, for the tags acquired by the release helper.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";
import {
  declarationFragmentPattern,
  readManagedFilesDeclaration,
} from "./open-dough-payload-declaration.mjs";
import { directoryFormatInstaller } from "./open-dough-payload-inventory.mjs";

/** @typedef {{ path: string, blob: string, mode: string, type: string }} TreeEntry */
/** @typedef {{ path: string, blob: string }} DeliveryFact */
/** @typedef {DeliveryFact & { tag: string }} DeliveredBlob */
/** @typedef {{ tag: string, tree: TreeEntry[], installer: string }} TagEvidence */

/** @param {string} id */
export function isGitObjectId(id) {
  return /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(id);
}
const listSkills = /^(?:Distribution\/)?src\/skills\//;

/** @param {string} history @param {string[]} args */
function git(history, args) {
  return execFileSync("git", ["-C", history, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 32 * 1024 * 1024,
  });
}

/**
 * Read object ids and names, not the payload bytes. NUL records preserve the
 * exact Git names without interpreting quoted tree output.
 * @param {string} history @param {string} tag
 * @returns {TreeEntry[]}
 */
function treeOf(history, tag) {
  return git(history, [
    "ls-tree",
    "-r",
    "-z",
    tag,
    "--",
    "install.sh",
    "src/install",
    "Distribution/src/install",
    "src/skills",
    "Distribution/src/skills",
  ])
    .split("\0")
    .filter(Boolean)
    .map((record) => {
      const match = /^([0-7]+) (\w+) ([0-9a-f]+)\t([\s\S]+)$/.exec(record);
      if (!match || !isGitObjectId(match[3]))
        throw new Error(`Cannot read a tree entry of ${tag}`);
      const [, mode, type, blob, path] = match;
      return { mode, type, blob, path };
    });
}

/** Fetch only declaration blobs in bulk. A failed prefetch still permits lazy
 * reads from the promisor remote. Keep local filter/transport noise quiet.
 * @param {string} history @param {string[]} blobs
 */
function prefetchBlobs(history, blobs) {
  if (!blobs.length) return;
  try {
    execFileSync(
      "git",
      [
        "-C",
        history,
        "-c",
        "fetch.negotiationAlgorithm=noop",
        "fetch",
        "--quiet",
        "--no-tags",
        "--no-write-fetch-head",
        "--recurse-submodules=no",
        "--filter=blob:none",
        "--stdin",
        "origin",
      ],
      {
        input: `${[...new Set(blobs)].join("\n")}\n`,
        stdio: ["pipe", "ignore", "ignore"],
      },
    );
  } catch {
    // Optional eager fetch, as in the historical shell adapter.
  }
}

/** Materialize the tag's installer data only; never execute it.
 * @param {string} history @param {string} tag @param {string} root @param {string} path
 */
function materializeDeclaration(history, tag, root, path) {
  // The tree names this blob. Failure to read it is an unavailable
  // history, not an unreadable declaration in a readable older release.
  const bytes = git(history, ["show", `${tag}:${path}`]);
  const destination = join(root, path);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, bytes);
}

/** @param {TagEvidence} release @param {RegExp} prefix
 * @param {(entry: TreeEntry) => boolean} includes
 * @returns {DeliveredBlob[]}
 */
function deliveredBlobs({ tag, tree }, prefix, includes) {
  return tree.flatMap((entry) => {
    if (!prefix.test(entry.path) || entry.type !== "blob") return [];
    const path = entry.path.replace(prefix, "");
    if (!includes({ ...entry, path })) return [];
    // The classifier's existing transport is line-based. Do not accept an
    // ambiguous path as evidence for removing some different file.
    if (!path || /[\t\r\n]/.test(path))
      throw new Error(`Unrepresentable delivered path in ${tag}`);
    return [{ tag, path, blob: entry.blob }];
  });
}

/**
 * Read each acquired tag's delivered path/blob evidence. Directory tags use
 * their Git tree; list tags use the checked declaration reader, then intersect
 * the stated paths with the actual Git tree (including the former src layout).
 * An unreadable installer/declaration contributes nothing. Directory tags
 * precede list tags, preserving the shell classifier's evidence order.
 * @param {string} history @param {readonly string[]} tags
 * @returns {DeliveredBlob[]}
 */
export function readReleaseHistory(history, tags) {
  if (tags.some((tag) => !/^v[0-9]+\.[0-9]+\.[0-9]+$/.test(tag)))
    throw new Error("Release history requires numeric release tags");
  const scratch = mkdtempSync(`${history}.declarations-`);
  try {
    const releases = tags.map((tag) => ({
      tag,
      tree: treeOf(history, tag),
      installer: join(scratch, tag, "install.sh"),
    }));
    prefetchBlobs(
      history,
      releases.flatMap(({ tree }) =>
        tree
          .filter(({ path }) => path === "install.sh")
          .map(({ blob }) => blob),
      ),
    );
    /** @type {DeliveredBlob[]} */
    const evidence = [];
    /** @type {TagEvidence[]} */
    const lists = [];
    for (const release of releases) {
      const root = dirname(release.installer);
      if (!release.tree.some(({ path }) => path === "install.sh")) continue;
      materializeDeclaration(history, release.tag, root, "install.sh");
      if (directoryFormatInstaller(release.installer)) {
        evidence.push(
          ...deliveredBlobs(
            release,
            /^Distribution\/src\/skills\//,
            (entry) => entry.mode !== "120000",
          ),
        );
      } else {
        lists.push(release);
      }
    }
    prefetchBlobs(
      history,
      lists.flatMap(({ tree }) =>
        tree
          .filter(({ path }) => declarationFragmentPattern.test(path))
          .map(({ blob }) => blob),
      ),
    );
    for (const release of lists) {
      for (const { path } of release.tree)
        if (declarationFragmentPattern.test(path))
          materializeDeclaration(
            history,
            release.tag,
            dirname(release.installer),
            path,
          );
      const declaration = readManagedFilesDeclaration(release.installer);
      if (declaration.outcome !== "read") continue;
      const paths = new Set(declaration.paths);
      evidence.push(
        ...deliveredBlobs(release, listSkills, ({ path }) => paths.has(path)),
      );
    }
    return evidence;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (isDirectEntry(import.meta.url)) {
  const [, , history, ...tags] = process.argv;
  try {
    for (const { path, blob } of readReleaseHistory(history, tags))
      process.stdout.write(`${path}\t${blob}\n`);
  } catch (error) {
    console.error(
      `Cannot read release history: ${error instanceof Error ? error.message : error}`,
    );
    process.exitCode = 1;
  }
}
