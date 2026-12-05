// @ts-check
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readReleaseHistory } from "../../src/install/open-dough-release-history.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

const sourceBuilder = fileURLToPath(
  new URL("../support/release-source.mjs", import.meta.url),
);
const install = fileURLToPath(new URL("../../src/install/", import.meta.url));

test("actual acquired tags identify only the paths each release delivered", (t) => {
  const root = mkdtempSync(join(tmpdir(), "dough-history-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "source");
  const history = join(root, "history");
  const core = "dough-update/SKILL.md";
  const retiredDirectory = "retired-directory/reference.md";
  const older = "retired/references/a.md";
  const dropped = "retired/references/b.md";
  const withheld = "source-only/notes.md";
  const newPath = "new/notes.md";
  const date = "2026-09-01T00:00:00";
  // Existing MakeMe repository materializer, through its release-source entry.
  // Each release states only a few source files; it never copies the full payload.
  execFileSync(process.execPath, [sourceBuilder, source], {
    input: JSON.stringify({
      revisions: [
        {
          name: "unreadable historical declaration",
          release: makeMe.aRelease
            .with({
              version: "0.0.9",
              taggedAt: date,
              marker: "unreadable",
              payload: {
                [core]: "bad core",
                "bad/notes.md": "never delivered",
              },
            })
            .please(),
          files: { "install.sh": "managed_files=(dough-update/SKILL.md)\n" },
        },
        {
          name: "directory delivery and lightweight tag",
          tags: ["v0.0.11"],
          release: makeMe.aRelease
            .with({
              version: "0.0.10",
              taggedAt: date,
              marker: "directory",
              payload: {
                [core]: "directory core",
                [retiredDirectory]: "directory retired bytes",
              },
            })
            .please(),
        },
        {
          name: "grouped declaration delivers former-layout file",
          release: makeMe.aRelease
            .with({
              version: "0.1.0",
              taggedAt: date,
              declaration: "grouped",
              marker: "grouped",
              payload: {
                [core]: "grouped core",
                [dropped]: "first b",
                [older]: "former a",
                [withheld]: "source only",
              },
              withheld: [withheld],
              removed: [older],
            })
            .please(),
          files: { [`src/skills/${older}`]: "former a" },
        },
        {
          name: "later inline list changes a delivered blob",
          release: makeMe.aRelease
            .with({
              version: "0.1.1",
              taggedAt: date,
              declaration: "inline",
              marker: "inline",
              payload: {
                [core]: "inline core",
                [dropped]: "second b",
                [withheld]: "later source only",
              },
              withheld: [withheld],
            })
            .please(),
          remove: ["src/skills", "src/install"],
        },
        {
          name: "incoming directory",
          release: makeMe.aRelease
            .with({
              version: "0.1.2",
              taggedAt: date,
              marker: "incoming",
              payload: { [core]: "incoming core", [newPath]: "arrives" },
            })
            .please(),
        },
        {
          name: "later tag excluded from incoming history",
          release: makeMe.aRelease
            .with({
              version: "0.1.3",
              taggedAt: date,
              marker: "future",
              payload: {
                [core]: "future core",
                "future/notes.md": "future only",
              },
            })
            .please(),
        },
      ],
    }),
  });

  /** @param {string} releaseSource @param {string} fetchedHistory */
  const acquire = (releaseSource, fetchedHistory) =>
    spawnSync(
      "/bin/bash",
      [
        "-c",
        'set -euo pipefail; source "$1/open-dough-platform.sh"; source "$1/open-dough-release-version.sh"; source "$1/open-dough-release-resolve.sh"; source "$1/open-dough-release-leftovers.sh"; prepare_release_history "$2" "$3" 0.1.2',
        "acquire-history",
        install,
        releaseSource,
        fetchedHistory,
      ],
      { encoding: "utf8" },
    );
  const acquired = acquire(source, history);
  assert.equal(acquired.status, 0, acquired.stderr);
  assert.equal(acquired.stdout, "");
  assert.equal(acquired.stderr, "");

  const tags = ["v0.0.10", "v0.0.11", "v0.0.9", "v0.1.0", "v0.1.1", "v0.1.2"];
  /** @param {string} repo @param {...string} args */
  const git = (repo, ...args) =>
    execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
  assert.deepEqual(git(history, "tag", "--list").split("\n"), tags);
  assert.equal(git(source, "cat-file", "-t", "v0.0.10"), "tag");
  assert.equal(git(source, "cat-file", "-t", "v0.0.11"), "commit");
  for (const tag of tags)
    assert.equal(
      git(history, "rev-parse", `${tag}^{}`),
      git(source, "rev-parse", `${tag}^{}`),
    );

  /** @param {string} tag @param {string} path @param {string} bytes */
  const fact = (tag, path, bytes) => ({
    tag,
    path,
    blob: execFileSync("git", ["-C", source, "hash-object", "--stdin"], {
      input: bytes,
      encoding: "utf8",
    }).trim(),
  });
  // Expectations come from the facts above and Git's hash of those literal
  // bytes, never from the inventory or an enumeration of the tagged tree.
  const expected = [
    fact("v0.0.10", core, "directory core"),
    fact("v0.0.10", retiredDirectory, "directory retired bytes"),
    fact("v0.0.11", core, "directory core"),
    fact("v0.0.11", retiredDirectory, "directory retired bytes"),
    fact("v0.1.2", core, "incoming core"),
    fact("v0.1.2", newPath, "arrives"),
    fact("v0.1.0", core, "grouped core"),
    fact("v0.1.0", dropped, "first b"),
    fact("v0.1.0", older, "former a"),
    fact("v0.1.1", core, "inline core"),
    fact("v0.1.1", dropped, "second b"),
  ];
  assert.deepEqual(readReleaseHistory(history, tags), expected);
  assert.throws(() => readReleaseHistory(history, ["v0.1.3"]));
  const unavailable = acquire(
    join(root, "missing-source"),
    join(root, "not-acquired"),
  );
  assert.notEqual(unavailable.status, 0);
  assert.equal(unavailable.stdout, "");
  assert.match(unavailable.stderr, /Failed to fetch tags/);
  assert.equal(
    readFileSync(`${history}.declared`, "utf8"),
    expected.map(({ path, blob }) => `${path}\t${blob}\n`).join(""),
  );
});
