// @ts-check
// The files a release revision publishes, from the Open Dough working tree's
// payload and the release's deltas, without Git.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  markedPayloadBytes,
  markedPayloadPath,
  openDoughSource,
  releaseDeclarationFiles,
  shippedPayload,
} from "./releaseTestData.mjs";

/** @typedef {import("./releaseTestData.mjs").Release} Release */

const skillsPrefix = "Distribution/src/skills/";
const markedSkill = `${skillsPrefix}${markedPayloadPath}`;

/**
 * The release files sourced from the working tree: the installer modules
 * and, unless explicitly supplied as payload facts, the payload it does not
 * remove.
 * @param {Release} release
 */
function workingTreePaths(release) {
  return [
    ...readdirSync(join(openDoughSource, "Distribution/src/install"))
      .filter((module) => /\.(sh|mjs)$/.test(module))
      .map((module) => `Distribution/src/install/${module}`),
    ...(release.payload === undefined
      ? shippedPayload(release).map((path) => `${skillsPrefix}${path}`)
      : []),
  ];
}

/**
 * The shipped paths among `files` the working tree holds as executable.
 * @param {Readonly<Record<string, string | Buffer>>} files
 * @param {Release} release
 */
export function releaseExecutables(files, release) {
  return workingTreePaths(release).filter(
    (path) =>
      Object.hasOwn(files, path) &&
      statSync(join(openDoughSource, path)).mode & 0o111,
  );
}

/**
 * The files after `release` applies to `files`. Shipped paths the files lack
 * are copied from the working tree, so a first release copies the payload
 * once and a later release restores what an earlier one removed. It removes
 * the release's removed payload, writes its added payload, its installer, its
 * `VERSION` and its one changelog entry. A full working-tree release appends
 * its payload marker to dough-update/SKILL.md; an explicit small payload
 * replaces the prior skills tree with the exact stated file contents.
 * @param {Readonly<Record<string, string | Buffer>>} files
 * @param {Release} release
 * @returns {Record<string, string | Buffer>}
 */
export function releaseFiles(files, release) {
  const { version, marker, removed, added, payload } = release;
  const removedPaths = removed.map((path) => `${skillsPrefix}${path}`);
  const isRemoved = (/** @type {string} */ path) =>
    removedPaths.some(
      (removedPath) =>
        path === removedPath || path.startsWith(`${removedPath}/`),
    );
  const copied = workingTreePaths(release)
    .filter((path) => !Object.hasOwn(files, path))
    .map((path) => [path, readFileSync(join(openDoughSource, path))]);
  const retained = Object.entries(files).filter(
    ([path]) => payload === undefined || !path.startsWith(skillsPrefix),
  );
  const explicit = Object.entries(payload ?? {}).map(([path, content]) => [
    `${skillsPrefix}${path}`,
    content,
  ]);
  return {
    ...Object.fromEntries(
      [...retained, ...copied, ...explicit].filter(
        ([path]) => !isRemoved(/** @type {string} */ (path)),
      ),
    ),
    ...Object.fromEntries(
      Object.entries(added).map(([path, content]) => [
        `${skillsPrefix}${path}`,
        content,
      ]),
    ),
    ...releaseDeclarationFiles(release),
    VERSION: `${version}\n`,
    "CHANGELOG.md": `## ${version} - 2026-09-06\n\n${marker}\n`,
    ...(payload === undefined && {
      [markedSkill]: markedPayloadBytes(
        readFileSync(join(openDoughSource, markedSkill), "utf8"),
        marker,
      ),
    }),
  };
}
