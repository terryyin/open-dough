import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { selectLintFiles } from "../../../scripts/lint-file-selection.mjs";
import {
  committedLintFixture,
  env,
  gitOk,
  violation,
  write,
} from "./lint-runner-fixture.mjs";
import { makeMe } from "./makeMe.mjs";

function lint(cwd) {
  const result = spawnSync("node", ["scripts/lint.mjs"], {
    cwd,
    env,
    encoding: "utf8",
  });
  return { status: result.status, output: result.stdout + result.stderr };
}

// A committed repository running this repository's lint runner and config,
// holding clean source and an ignored nested build bundle with a violation.
function lintFixture(t) {
  return committedLintFixture(
    t,
    makeMe.aRepository
      .withRevision("fixture", {
        backlog: null,
        files: {
          "src/ok.mjs": "export const ok = 1;\n",
          "dashboard/dashboard/dist/assets/b.js": violation,
        },
      })
      .please(),
  );
}

test("lint reports no finding for ignored nested build output", async (t) => {
  const fixture = await lintFixture(t);

  const clean = lint(fixture);
  assert.equal(clean.status, 0, clean.output);
  assert.doesNotMatch(clean.output, /b\.js|problem/);
});

function selectionFixture(t, files = {}) {
  return committedLintFixture(
    t,
    makeMe.aRepository
      .withRevision("selection", { backlog: null, files })
      .please(),
    { dependencies: false },
  );
}

test("whole-tree selection excludes a linked worktree's source from its enclosing checkout", async (t) => {
  const fixture = await selectionFixture(t, {
    "src/ok.mjs": "export const ok = 1;\n",
  });
  const worktree = join(fixture, ".worktrees/w");
  gitOk(fixture, "worktree", "add", "--quiet", worktree);
  write(join(worktree, "src/bad.mjs"), violation);

  const enclosing = await selectLintFiles(fixture, "all");
  const inside = await selectLintFiles(worktree, "all");

  assert.ok(!enclosing.eslintFiles.some((file) => file.endsWith("bad.mjs")));
  assert.ok(inside.eslintFiles.includes("src/bad.mjs"));
});

test("whole-tree selection includes new untracked script source", async (t) => {
  const fixture = await selectionFixture(t);
  write(join(fixture, "src/new.mjs"), violation);

  const selection = await selectLintFiles(fixture, "all");

  assert.ok(selection.eslintFiles.includes("src/new.mjs"));
});

test("changed selection excludes a deleted shell script", async (t) => {
  const fixture = await selectionFixture(t, {
    "scripts/deleted.sh": '#!/bin/sh\nprintf "%s\\n" old\n',
  });
  rmSync(join(fixture, "scripts/deleted.sh"));

  const selection = await selectLintFiles(fixture, "changed");

  assert.ok(!selection.shellFiles.includes("scripts/deleted.sh"));
});

test("changed selection honors root-anchored ignore patterns for untracked files", async (t) => {
  const fixture = await selectionFixture(t);
  write(
    join(fixture, ".prettierignore"),
    `${readFileSync(join(fixture, ".prettierignore"), "utf8")}/root-only.json\n`,
  );
  gitOk(fixture, "add", ".prettierignore");
  gitOk(fixture, "commit", "--quiet", "-m", "root-only ignore");
  write(join(fixture, "root-only.json"), '{"root":1}\n');
  write(join(fixture, "src/root-only.json"), '{"nested":1}\n');

  const selection = await selectLintFiles(fixture, "changed");

  assert.deepEqual(selection.prettierFiles, ["src/root-only.json"]);
});

test("changed selection excludes untouched committed script source", async (t) => {
  const fixture = await selectionFixture(t, {
    "src/committed.mjs": violation,
  });
  write(join(fixture, "src/new.mjs"), "export const ok = 2;\n");

  const selection = await selectLintFiles(fixture, "changed");

  assert.deepEqual(selection.eslintFiles, ["src/new.mjs"]);
});
