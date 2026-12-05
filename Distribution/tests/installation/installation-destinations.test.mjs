// @ts-check
import assert from "node:assert/strict";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { planInstallation } from "../../src/install/open-dough-installation.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

/** @param {string} directory */
function tree(directory) {
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .sort()
    .map((name) => {
      const path = join(directory, name);
      const entry = lstatSync(path);
      const contents = entry.isSymbolicLink()
        ? readlinkSync(path)
        : entry.isFile()
          ? readFileSync(path)
          : null;
      return {
        name,
        inode: entry.ino,
        mode: entry.mode,
        mtime: entry.mtimeMs,
        contents,
      };
    });
}

/** @typedef {import("../../src/install/open-dough-installation.mjs").NativeRoot} NativeRoot */
/** @typedef {(path: string, outside: string) => void} PlaceEntry */
/** @typedef {(path: string, native: NativeRoot) => string} RefusalMessage */

/** @type {PlaceEntry} */
const writeFile = (path) => writeFileSync(path, "private contents");
/** @type {PlaceEntry} */
const linkDirectory = (path, outside) => symlinkSync(outside, path);

/** @type {RefusalMessage} */
const rootLink = (path, { platform, root }) =>
  `Unsafe destination: ${platform} skill root ${root} uses a symlink at ${path}.`;
/** @type {RefusalMessage} */
const rootFile = (path, { platform, root }) =>
  `Unsafe destination: ${platform} skill root ${root} has a non-directory path component at ${path}.`;
/** @param {string} kind @returns {RefusalMessage} */
const collision = (kind) => (path) =>
  `Unsafe destination collision: expected a managed ${kind} at ${path}. Move the conflicting entry aside, then retry.`;

/** @type {{ name: string, at: string, place: PlaceEntry, message: RefusalMessage }[]} */
const cases = [
  {
    name: "symlinked host directory",
    at: "..",
    place: linkDirectory,
    message: rootLink,
  },
  {
    name: "symlinked skill root",
    at: ".",
    place: linkDirectory,
    message: rootLink,
  },
  {
    name: "file at the host directory",
    at: "..",
    place: writeFile,
    message: rootFile,
  },
  {
    name: "file at the skill root",
    at: ".",
    place: writeFile,
    message: rootFile,
  },
  {
    name: "file at a managed skill directory",
    at: "dough-update",
    place: writeFile,
    message: collision("directory"),
  },
  {
    name: "symlinked managed directory",
    at: "dough-guide/references",
    place: linkDirectory,
    message: collision("directory"),
  },
  {
    name: "symlinked managed file",
    at: "dough-guide/SKILL.md",
    place: (path, outside) => symlinkSync(join(outside, "sentinel"), path),
    message: collision("file"),
  },
  {
    name: "dangling managed link",
    at: "dough-update/SKILL.md",
    place: (path, outside) => symlinkSync(join(outside, "absent"), path),
    message: collision("file"),
  },
  {
    name: "directory at a managed file",
    at: "dough-update/SKILL.md",
    place: (path) => mkdirSync(path),
    message: collision("file"),
  },
];

for (const platform of ["codex", "claude"]) {
  for (const mode of /** @type {const} */ (["ordinary", "forced"])) {
    for (const scenario of cases) {
      test(`${mode} refuses ${scenario.name} for ${platform} before changing either root`, (t) => {
        const directory = realpathSync(
          mkdtempSync(join(tmpdir(), "install-destinations-")),
        );
        t.after(() => rmSync(directory, { recursive: true, force: true }));
        const { request, target } = makeMe.anInstallRelease
          .in(directory)
          .please();
        const native = request.roots.find(
          (candidate) => candidate.platform === platform,
        );
        assert.ok(native);
        const outside = join(directory, "outside");
        const sentinel = join(outside, "sentinel");
        mkdirSync(outside);
        writeFileSync(sentinel, "private sentinel");
        const path = join(native.root, scenario.at);
        mkdirSync(dirname(path), { recursive: true });
        scenario.place(path, outside);
        const targetBefore = tree(target);
        const outsideBefore = tree(outside);

        const result = planInstallation({ ...request, mode });

        assert.deepEqual(result, {
          outcome: "refused",
          status: 1,
          message: scenario.message(path, native),
        });
        assert.deepEqual(tree(target), targetBefore);
        assert.deepEqual(tree(outside), outsideBefore);
      });
    }
  }
}
