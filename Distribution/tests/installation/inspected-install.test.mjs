// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  fetchPinnedSnapshot,
  gitText,
  pinnedReleaseFixture,
  publishNextRelease,
} from "../support/pinned-release-fixture.mjs";
import {
  assertInstalledRelease,
  releaseCommand,
  targetState,
} from "../support/small-release-fixture.mjs";

/** Run the public guide's Bash snippet, not another copy of its commands.
 * @param {string} identifyingCommand */
function guideBlock(identifyingCommand) {
  const guide = readFileSync(
    new URL("../../../docs/installation-and-updates.md", import.meta.url),
    "utf8",
  );
  const matches = [...guide.matchAll(/```bash\n([\s\S]*?)\n\s*```/g)]
    .map((match) => match[1])
    .filter((code) => code.includes(identifyingCommand));
  assert.equal(matches.length, 1, identifyingCommand);
  return matches[0];
}

/** @typedef {import("../support/pinned-release-fixture.mjs").PinnedReleaseFixture} PinnedReleaseFixture */

/** Inspect the pinned release's entry, its actual installer modules and
 * every payload file the guide's inventory snippet names.
 * @param {PinnedReleaseFixture} fixture
 * @param {string} snapshot
 * @param {NodeJS.ProcessEnv} env
 */
function inspectSnapshot(fixture, snapshot, env) {
  const helpers = gitText(
    snapshot,
    "ls-tree",
    "-r",
    "--name-only",
    fixture.commit,
    "--",
    "install.sh",
    "Distribution/src/install",
  ).split("\n");
  assert.ok(helpers.includes("install.sh"));
  for (const file of helpers)
    assert.ok(readFileSync(join(snapshot, file)).length);

  const listed = spawnSync(
    "/bin/bash",
    ["-c", guideBlock('payload=$(read_release_payload "${snapshot}")')],
    { env, encoding: "utf8" },
  );
  assert.equal(listed.status, 0, listed.stderr);
  const files = listed.stdout.trim().split("\n");
  assert.deepEqual(
    files.toSorted(),
    fixture.managedFiles
      .map((file) => join(snapshot, "Distribution/src/skills", file))
      .toSorted(),
  );
  for (const file of files) assert.ok(readFileSync(file).length);
}

/** Keep cleanup ownership for the whole direct workflow, even across the
 * separately observed inspection and the command that rechecks selection.
 * @param {PinnedReleaseFixture} fixture
 * @param {() => Promise<void>} afterInspection
 */
async function installInspected(fixture, afterInspection) {
  const installDir = join(fixture.directory, "owned inspection");
  const snapshot = join(installDir, "release");
  const sourceUrl = `file://${fixture.source}`;
  const env = {
    ...process.env,
    ...fixture.env,
    TMPDIR: fixture.workTmp,
    snapshot,
    release_source: join(snapshot, "Distribution/src"),
    selected_tag: fixture.selectedTag,
    selected_version: fixture.version,
    selected_commit: fixture.commit,
    source_url: sourceUrl,
    target_project: fixture.target,
    platform: "cursor",
  };
  mkdirSync(installDir);
  try {
    // The fixture facts name the expected peeled commit without executing
    // an uninspected helper. Verify the actual Git tag points to that ID.
    assert.equal(
      gitText(fixture.source, "rev-parse", `${fixture.selectedTag}^{}`),
      fixture.commit,
    );
    fetchPinnedSnapshot(fixture, snapshot);
    inspectSnapshot(fixture, snapshot, env);
    await afterInspection();
    const result = spawnSync(
      "/bin/bash",
      ["-c", guideBlock("Release selection changed after inspection;")],
      {
        env,
        cwd: fixture.directory,
        encoding: "utf8",
      },
    );
    const head = gitText(snapshot, "rev-parse", "HEAD");
    const drift = gitText(snapshot, "status", "--porcelain");
    return { result, head, drift, installDir, sourceUrl };
  } finally {
    rmSync(installDir, { recursive: true });
  }
}

test("the public guide installs its inspected tag directly and cleans its checkout", async (t) => {
  const fixture = await pinnedReleaseFixture(t);
  const before = targetState(fixture.target);

  const { result, head, drift, installDir, sourceUrl } = await installInspected(
    fixture,
    async () => {},
  );

  assert.equal(result.status, 0, result.stderr);
  assert.ok(
    result.stdout.includes("installed Open Dough guidance"),
    result.stdout,
  );
  assert.ok(
    result.stdout.includes(`(version ${fixture.version}).`),
    result.stdout,
  );
  assertInstalledRelease(
    fixture,
    fixture.source,
    fixture.version,
    before,
    sourceUrl,
  );
  assert.equal(head, fixture.commit);
  assert.equal(drift, "");
  assert.equal(readFileSync(fixture.leak, "utf8"), "");
  assert.ok(!existsSync(installDir) && existsSync(fixture.directory));
});

test("the public guide refuses a newer release published after inspection without repinning or writing, and cleans its checkout", async (t) => {
  const fixture = await pinnedReleaseFixture(t);
  const before = targetState(fixture.target);

  const { result, head, drift, installDir } = await installInspected(
    fixture,
    async () => {
      await publishNextRelease(fixture, "0.1.11");
      const validation = releaseCommand(fixture, [
        "validate-checkout",
        fixture.source,
      ]);
      assert.equal(validation.status, 0, validation.stderr);
      assert.equal(validation.stdout.trim(), "0.1.11");
    },
  );

  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.ok(
    result.stderr.includes(
      "Release selection changed after inspection; not replacing inspected files or installing.",
    ),
    result.stderr,
  );
  assert.ok(
    !result.stdout.includes("installed Open Dough") &&
      !result.stdout.includes("Recorded version"),
    result.stdout,
  );
  assert.deepEqual(targetState(fixture.target), before);
  assert.equal(head, fixture.commit);
  assert.equal(drift, "");
  assert.equal(readFileSync(fixture.trace, "utf8"), "");
  assert.equal(readFileSync(fixture.leak, "utf8"), "");
  assert.ok(!existsSync(installDir) && existsSync(fixture.directory));
});
