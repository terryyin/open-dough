// @ts-check
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fixtureFiles } from "./fixture-observation.mjs";
import { makeMe } from "./releaseMakeMe.mjs";

/** A private small payload, client with unrelated files, and owned command TMPDIR.
 * @param {import("node:test").TestContext} t
 */
export function smallReleaseFixture(t) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), "small-release-")));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request, target } = makeMe.anInstallRelease
    .withUnrelatedClientFiles()
    .in(directory)
    .please();
  const workTmp = join(directory, "apply-tmp");
  mkdirSync(workTmp);
  return {
    directory,
    target,
    request,
    workTmp,
    managedFiles: request.managedFiles,
  };
}

/** @typedef {ReturnType<typeof smallReleaseFixture>} SmallReleaseFixture */

const releaseHelper = fileURLToPath(
  new URL("../../src/install/open-dough-release.sh", import.meta.url),
);

/**
 * The public shell command: run in the private fixture's environment.
 * @param {SmallReleaseFixture} fixture
 * @param {string[]} args
 * @param {string} [entry]
 * @param {NodeJS.ProcessEnv} [env]
 */
export function releaseCommand(fixture, args, entry = releaseHelper, env = {}) {
  return spawnSync("/bin/bash", [entry, ...args], {
    cwd: fixture.directory,
    env: { ...process.env, ...env, TMPDIR: fixture.workTmp },
    encoding: "utf8",
  });
}

/** @param {SmallReleaseFixture} fixture @param {string} source @param {string[]} [options]
 * @param {string} [entry] @param {NodeJS.ProcessEnv} [env] */
export function applyRelease(fixture, source, options = [], entry, env) {
  return releaseCommand(
    fixture,
    [
      "apply",
      "--url",
      source,
      "--target",
      fixture.target,
      "--platform",
      "cursor",
      ...options,
    ],
    entry,
    env,
  );
}

/** Snapshot file paths and bytes, including empty directories.
 * @param {string} target
 */
export function targetState(target) {
  return {
    entries: readdirSync(target, { recursive: true, encoding: "utf8" }).sort(),
    files: fixtureFiles(target),
  };
}

/** @param {SmallReleaseFixture} fixture */
export function assertTemporaryWorkRemoved(fixture) {
  // macOS's xcrun launcher may place its own database in TMPDIR.
  assert.deepEqual(
    readdirSync(fixture.workTmp).filter((path) => path !== "xcrun_db"),
    [],
  );
}

/**
 * Observe both native roots against the expected tagged tree, not the
 * installer inventory or the latest branch. Retain every unrelated file.
 * @param {SmallReleaseFixture} fixture
 * @param {string} source
 * @param {string} version
 * @param {ReturnType<typeof targetState>} before
 * @param {string} [recordedSource]
 */
export function assertInstalledRelease(
  fixture,
  source,
  version,
  before,
  recordedSource = realpathSync(source),
) {
  const roots = [".agents/skills", ".claude/skills"];
  for (const file of fixture.managedFiles) {
    const expected = execFileSync("git", [
      "-C",
      source,
      "show",
      `v${version}:Distribution/src/skills/${file}`,
    ]);
    for (const root of roots)
      assert.deepEqual(
        readFileSync(join(fixture.target, root, file)),
        expected,
        `${root}/${file}`,
      );
  }
  for (const root of roots) {
    const destination = join(fixture.target, root, "dough-update");
    assert.equal(
      readFileSync(join(destination, "VERSION"), "utf8"),
      `${version}\n`,
    );
    assert.equal(
      readFileSync(join(destination, "SOURCE"), "utf8"),
      `${recordedSource}\n`,
    );
  }
  const after = targetState(fixture.target);
  assert.ok(!after.entries.includes(".cursor/skills/dough-update"));
  const managed = roots.flatMap((root) => [
    ...fixture.managedFiles.map((file) => `${root}/${file}`),
    `${root}/dough-update/VERSION`,
    `${root}/dough-update/SOURCE`,
  ]);
  assert.deepEqual(
    after.files.filter(([file]) => !managed.includes(file)),
    before.files,
  );
}
