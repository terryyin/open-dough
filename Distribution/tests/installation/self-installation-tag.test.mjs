// @ts-check
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkSelfInstallation } from "../../../scripts/check-self-installation.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

const support = fileURLToPath(new URL("../support/", import.meta.url));
const scripts = fileURLToPath(new URL("../../../scripts/", import.meta.url));
const skills = "Distribution/src/skills";
const core = "dough-update/SKILL.md";
const reference = "dough-guide/references/notes.md";
const newPath = "dough-new/SKILL.md";
const recordedVersion = "0.1.10";
const payload = { [core]: "tagged updater", [reference]: "tagged reference" };
const newBytes = "source-only new skill";
const matched = { outcome: "matched" };

/** @param {string} target @param {...string} args */
function git(target, ...args) {
  return execFileSync("git", ["-C", target, ...args], {
    encoding: "utf8",
  }).trim();
}

/** @param {import("node:test").TestContext} t */
function fixture(t) {
  const temporary = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), "tag-")));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const target = join(temporary, "self installation");
  const recordedSource = `file://${join(temporary, "absent source")}`;
  const release = makeMe.aRelease
    .with({
      version: recordedVersion,
      taggedAt: "2026-09-01T00:00:00",
      marker: "current",
      payload,
    })
    .please();
  execFileSync(
    process.execPath,
    [join(support, "release-source.mjs"), target],
    {
      input: JSON.stringify({
        revisions: [{ name: "tagged release", release }],
      }),
    },
  );
  // Install the actual tiny tagged release before altering its source.
  const installer = join(target, "install.sh");
  const args = [installer, "--target", target, "--source", recordedSource];
  execFileSync("/bin/bash", args);
  const agents = join(target, ".agents/skills");
  const claude = join(target, ".claude/skills");
  const roots = [agents, claude];
  const destinations = roots.map((root) => join(root, "dough-update"));
  const expected = {
    ...payload,
    "dough-update/VERSION": `${recordedVersion}\n`,
    "dough-update/SOURCE": `${recordedSource}\n`,
  };
  for (const root of roots)
    for (const [path, bytes] of Object.entries(expected))
      assert.equal(fs.readFileSync(join(root, path), "utf8"), bytes);
  return { temporary, target, agents, claude, destinations };
}

/** @param {ReturnType<typeof fixture>} f */
function developSource(f) {
  // HEAD itself diverges from the recorded tag, not just the working tree.
  fs.writeFileSync(join(f.target, skills, core), "source-only committed edit");
  const added = join(f.target, skills, newPath);
  fs.mkdirSync(dirname(added), { recursive: true });
  fs.writeFileSync(added, newBytes);
  git(f.target, "add", skills);
  git(f.target, "commit", "-m", "Develop the source after the release");
  assert.notEqual(
    git(f.target, "rev-parse", "HEAD"),
    git(f.target, "rev-parse", `refs/tags/v${recordedVersion}^{}`),
  );
}

/** @param {string} root */
function snapshot(root) {
  return [".", ...fs.readdirSync(root, { recursive: true, encoding: "utf8" })]
    .sort()
    .map((path) => {
      const file = join(root, path);
      const state = fs.lstatSync(file);
      return [
        path,
        state.mode,
        state.mtimeMs,
        state.isFile()
          ? fs.readFileSync(file)
          : state.isSymbolicLink()
            ? fs.readlinkSync(file)
            : null,
      ];
    });
}

/** @param {ReturnType<typeof fixture>} f @param {unknown} expected */
function verify(f, expected) {
  const before = snapshot(f.target);
  assert.deepEqual(
    checkSelfInstallation(f.target, f.target, f.destinations),
    expected,
  );
  assert.deepEqual(snapshot(f.target), before);
}

/** @param {string} root @param {string} path */
const different = (root, path) => ({ outcome: "different", root, path });

test("both roots match their current local tag even with unavailable recorded source", (t) => {
  const f = fixture(t);
  verify(f, matched);
});

test("committed and uncommitted source development never replace the recorded local tag", (t) => {
  const f = fixture(t);
  developSource(f);
  fs.writeFileSync(join(f.target, skills, reference), "working-tree-only edit");
  git(f.target, "branch", `v${recordedVersion}`);
  verify(f, matched);
});

for (const platform of /** @type {const} */ (["agents", "claude"])) {
  test(`edited delivered bytes in ${platform} name that native root and path`, (t) => {
    const f = fixture(t);
    fs.writeFileSync(join(f[platform], core), "local edit");
    verify(f, different(f[platform], core));
  });
}

test("a candidate-only path collides even when its bytes match current source", (t) => {
  const f = fixture(t);
  developSource(f);
  const collision = join(f.agents, newPath);
  fs.mkdirSync(dirname(collision), { recursive: true });
  fs.writeFileSync(collision, newBytes);
  verify(f, different(f.agents, newPath));
});

test("a missing recorded tag refuses rather than falling back to HEAD or a branch", (t) => {
  const f = fixture(t);
  for (const destination of f.destinations)
    fs.writeFileSync(join(destination, "VERSION"), "9.9.9\n");
  git(f.target, "branch", "v9.9.9");
  verify(f, {
    outcome: "refused",
    message: `No numeric release tag v9.9.9 in ${f.target}`,
  });
});

test("a local tag that cannot be archived names the materialization failure", (t) => {
  const f = fixture(t);
  const blob = git(
    f.target,
    "rev-parse",
    `refs/tags/v${recordedVersion}:${skills}/${core}`,
  );
  git(f.target, "tag", "v9.9.9", blob);
  for (const destination of f.destinations)
    fs.writeFileSync(join(destination, "VERSION"), "9.9.9\n");
  const before = snapshot(f.target);
  const result = checkSelfInstallation(f.target, f.target, f.destinations);
  assert.equal(result.outcome, "refused");
  assert.ok(
    result.message.endsWith(
      `Failed to materialize local tag v9.9.9 from ${f.target}`,
    ),
  );
  assert.deepEqual(snapshot(f.target), before);
});

test("a missing archive extractor refuses and cleans private scratch", (t) => {
  const f = fixture(t);
  const bin = join(f.temporary, "git only");
  fs.mkdirSync(bin);
  const actualGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  fs.symlinkSync(actualGit, join(bin, "git"));
  const scratch = join(f.temporary, "checker temporary");
  fs.mkdirSync(scratch);
  const before = snapshot(f.target);
  const entry = join(scripts, "check-self-installation.mjs");
  const args = [entry, f.target, f.target, ...f.destinations];
  const env = { ...process.env, PATH: bin, TMPDIR: scratch };
  const run = spawnSync(process.execPath, args, { encoding: "utf8", env });
  const diagnostic = `Failed to materialize local tag v${recordedVersion} from ${f.target}`;
  assert.deepEqual(
    [run.status, run.stdout, run.stderr],
    [1, `refused\0spawnSync tar ENOENT\n${diagnostic}\0`, ""],
  );
  assert.deepEqual(snapshot(f.target), before);
  assert.deepEqual(fs.readdirSync(scratch), []);
});

test("the copied system Bash checker renders the real agreement, comparison and tag outcomes", (t) => {
  const f = fixture(t);
  developSource(f);
  const scriptDir = join(f.target, "scripts");
  fs.mkdirSync(scriptDir);
  for (const path of [
    "check-self-installation.sh",
    "check-self-installation.mjs",
    "check-self-installation-records.mjs",
  ])
    fs.copyFileSync(join(scripts, path), join(scriptDir, path));
  const scratch = join(f.temporary, "checker temporary");
  fs.mkdirSync(scratch);
  /** @param {number} status @param {string} stderr */
  function check(status, stderr) {
    const before = snapshot(f.target);
    const run = spawnSync(
      "/bin/bash",
      [join(scriptDir, "check-self-installation.sh"), f.target],
      {
        encoding: "utf8",
        env: { ...process.env, TMPDIR: scratch },
      },
    );
    assert.deepEqual(
      [run.status, run.stdout, run.stderr],
      [status, "", stderr],
    );
    assert.deepEqual(snapshot(f.target), before);
    assert.deepEqual(fs.readdirSync(scratch), []);
  }
  check(0, "");
  fs.writeFileSync(join(f.claude, core), "edited installed copy");
  check(1, `Managed payload mismatch: ${f.claude} ${core}\n`);
  fs.writeFileSync(join(f.claude, core), payload[core]);
  fs.writeFileSync(join(f.destinations[1], "VERSION"), "0.1.1\n");
  check(
    1,
    `Self-installation record disagreement: ${f.destinations[0]}/VERSION 0.1.10 ${f.destinations[1]}/VERSION 0.1.1\n`,
  );
  fs.writeFileSync(join(f.destinations[0], "VERSION"), "0.1.1\n");
  check(1, `No numeric release tag v0.1.1 in ${f.target}\n`);
});
