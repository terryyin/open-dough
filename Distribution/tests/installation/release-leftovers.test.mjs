// @ts-check
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  classifyLeftovers,
  removeLeftovers,
} from "../../src/install/open-dough-release-leftovers.mjs";

const core = "dough-update/SKILL.md";
const older = "dough-retired/references/a.md";
const directoryOnly = "dough-directory-retired/c.md";
const dropped = "dough-adr-awareness/extras/b.md";
const sourceOnly = "dough-manual-testing/references/exploration-workspace.md";
const clientNotes = "dough-adr-awareness/extras/project-notes.md";
const wrappers = [
  "dough-execute-plan/scripts/watch-ci.mjs",
  "dough-makeme/scripts/select-makeme.mjs",
  "dough-makeme/scripts/changed-makeme.mjs",
  "dough-product-backlog/scripts/product-backlog-git-cherry-pick.mjs",
  "dough-product-backlog/scripts/product-backlog-git-cherry-pick-aggregate.mjs",
  "dough-product-backlog/scripts/product-backlog-git-cherry-pick-stop.mjs",
];
const incoming = [core, "new/reference.md"];

/** @param {string} root @param {Readonly<Record<string,string>>} files */
function writeFiles(root, files) {
  for (const [path, bytes] of Object.entries(files)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
}

/** @param {string} root */
function snapshot(root) {
  return [".", ...readdirSync(root, { recursive: true, encoding: "utf8" })]
    .sort()
    .map((path) => {
      const file = join(root, path);
      const state = lstatSync(file);
      const bytes = state.isFile()
        ? readFileSync(file)
        : state.isSymbolicLink()
          ? readlinkSync(file)
          : null;
      return [path, state.mode, state.mtimeMs, bytes];
    });
}

/** @param {import("node:test").TestContext} t @param {"sha1" | "sha256"} [objectFormat] */
function fixture(t, objectFormat = "sha1") {
  const temporary = mkdtempSync(join(tmpdir(), "release-leftovers-"));
  t.after(() => rmSync(temporary, { recursive: true, force: true }));
  const history = join(temporary, "history");
  execFileSync("git", [
    "init",
    "--quiet",
    `--object-format=${objectFormat}`,
    history,
  ]);
  /** @param {string} path @param {string} bytes */
  const fact = (path, bytes) => ({
    path,
    blob: createHash(objectFormat)
      .update(`blob ${Buffer.byteLength(bytes)}\0`)
      .update(bytes)
      .digest("hex"),
  });
  const delivered = [
    fact(core, "old updater"),
    fact(directoryOnly, "directory version"),
    fact(older, "earlier list version"),
    fact(dropped, "first version"),
    fact(dropped, "later version"),
    fact("formerly-file/notes.md", "once a file"),
    fact("absent/file.md", "absent"),
    fact("link/reference.md", "former regular file"),
    ...wrappers.map((path) => fact(path, "retired wrapper")),
  ];
  const target = join(temporary, "client");
  const roots = [
    join(target, ".agents/skills"),
    join(target, ".claude/skills"),
  ];
  writeFiles(target, {
    ".planning/open-dough.json": '{"sentinel":true}',
    "keep this file.txt": "client project",
  });
  for (const root of roots) {
    writeFiles(root, {
      [core]: "old updater",
      "dough-update/VERSION": "0.1.1\n",
      "dough-update/SOURCE": history,
      "new/reference.md": "new installed file",
      [directoryOnly]: "directory version",
      [older]: "earlier list version",
      [dropped]: "first version",
      [sourceOnly]: "never delivered",
      [clientNotes]: "client sibling",
      "unrelated/SKILL.md": "client skill",
      "formerly-file/notes.md/own.md": "client directory",
      ...Object.fromEntries(wrappers.map((path) => [path, "retired wrapper"])),
    });
    mkdirSync(join(root, "link"));
    symlinkSync("../dough-update/SKILL.md", join(root, "link/reference.md"));
  }
  writeFiles(roots[1], {
    [directoryOnly]: "edited directory leftover",
    [dropped]: "later version",
  });
  return { temporary, history, target, roots, delivered };
}

/** @param {string} path */
const unedited = (path) => ({
  status: /** @type {const} */ ("unedited"),
  path,
});
/** @param {string} path */
const edited = (path) => ({ status: /** @type {const} */ ("edited"), path });

for (const format of /** @type {const} */ (["sha1", "sha256"])) {
  test(`${format} earlier tag blobs identify dropped files in both native roots without writes`, (t) => {
    const { history, target, roots, delivered } = fixture(t, format);
    const before = snapshot(target);
    const common = [
      unedited(older),
      unedited(dropped),
      ...wrappers.map(unedited),
    ];
    assert.deepEqual(
      classifyLeftovers(history, incoming, delivered, roots[0]),
      [unedited(directoryOnly), ...common],
    );
    assert.deepEqual(
      classifyLeftovers(history, incoming, delivered, roots[1]),
      [edited(directoryOnly), ...common],
    );
    assert.deepEqual(snapshot(target), before);
  });
}

test("invalid facts or a no-longer-regular removal cannot report success", (t) => {
  const { history, target, roots, delivered } = fixture(t);
  const before = snapshot(target);
  const malformed = [...delivered, { path: older, blob: "invalid" }];
  assert.throws(
    () => classifyLeftovers(history, incoming, malformed, roots[0]),
    /Invalid leftover delivery blob/,
  );
  assert.throws(
    () =>
      removeLeftovers(roots[0], [unedited("formerly-file/notes.md")], "all"),
    /Not a regular leftover file/,
  );
  assert.deepEqual(snapshot(target), before);
});

test("ordinary cleanup reports only unedited known files; force also removes edited files", (t) => {
  const { target, roots } = fixture(t);
  const selected = [
    edited(directoryOnly),
    unedited(older),
    unedited(dropped),
    ...wrappers.map(unedited),
  ];
  // Deliberate independent classification input, not the classifier result.
  for (const root of roots) {
    const ordinary = removeLeftovers(root, selected, "unedited");
    assert.deepEqual(ordinary, [older, dropped, ...wrappers]);
    assert.ok(existsSync(join(root, directoryOnly)));
    assert.ok(!existsSync(join(root, "dough-retired")));
    for (const path of wrappers)
      assert.ok(!existsSync(join(root, dirname(path))));
    assert.deepEqual(removeLeftovers(root, selected, "all"), [directoryOnly]);
    assert.ok(!existsSync(join(root, "dough-directory-retired")));
    const retained = {
      [sourceOnly]: "never delivered",
      [clientNotes]: "client sibling",
      [core]: "old updater",
      "new/reference.md": "new installed file",
      "formerly-file/notes.md/own.md": "client directory",
      "unrelated/SKILL.md": "client skill",
      "dough-update/VERSION": "0.1.1\n",
    };
    for (const [path, bytes] of Object.entries(retained))
      assert.equal(readFileSync(join(root, path), "utf8"), bytes);
    assert.equal(
      readlinkSync(join(root, "link/reference.md")),
      "../dough-update/SKILL.md",
    );
  }
  assert.equal(
    readFileSync(join(target, ".planning/open-dough.json"), "utf8"),
    '{"sentinel":true}',
  );
});

test("unavailable history fails classification and force discards partial removal lists", (t) => {
  const { temporary, target, roots, delivered } = fixture(t);
  const before = snapshot(target);
  const missing = join(temporary, "missing-source");
  assert.throws(() =>
    classifyLeftovers(missing, incoming, delivered, roots[0]),
  );
  const install = fileURLToPath(new URL("../../src/install/", import.meta.url));
  const work = join(temporary, "work");
  writeFiles(work, { "leftovers-codex": `unedited\t${older}\n` });
  const result = spawnSync(
    "/bin/bash",
    [
      "-c",
      'set -euo pipefail; source "$1/open-dough-platform.sh"; source "$1/open-dough-release-version.sh"; source "$1/open-dough-release-resolve.sh"; source "$1/open-dough-release-leftovers.sh"; find_release_leftovers_for_force "$2" "$3" "$4" "$5" 0.1.2; remove_found_leftovers "$2" "$4" 0.1.2 all',
      "force-unavailable",
      install,
      target,
      missing,
      work,
      temporary,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stderr,
    /Release history from .* is unavailable; files earlier releases declared were not checked or removed\./,
  );
  assert.equal(result.stdout, "");
  assert.equal(existsSync(join(work, "leftovers-codex")), false);
  assert.deepEqual(snapshot(target), before);
});
