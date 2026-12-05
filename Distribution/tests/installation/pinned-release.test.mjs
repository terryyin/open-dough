// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { appendFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  applyFrom,
  fetchPinnedSnapshot,
  gitText,
  pinnedReleaseFixture,
} from "../support/pinned-release-fixture.mjs";
import {
  assertInstalledRelease,
  assertTemporaryWorkRemoved,
  targetState,
} from "../support/small-release-fixture.mjs";

test("apply --checkout installs only the inspected tagged snapshot in both roots", async (t) => {
  const fixture = await pinnedReleaseFixture(t);
  const snapshot = join(fixture.directory, "snapshot");
  fetchPinnedSnapshot(fixture, snapshot);
  const before = targetState(fixture.target);

  const result = applyFrom(fixture, snapshot, ["--checkout", snapshot]);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Source: ${fixture.source}\n`));
  assert.ok(
    result.stdout.includes(
      `Release: ${fixture.selectedTag} (commit ${fixture.commit})\n`,
    ),
  );
  assert.ok(result.stdout.includes(`Outcome: installed ${fixture.version}`));
  assertInstalledRelease(fixture, fixture.source, fixture.version, before);
  assert.equal(readFileSync(fixture.leak, "utf8"), "");
  assert.equal(gitText(snapshot, "rev-parse", "HEAD"), fixture.commit);
  assert.equal(gitText(snapshot, "status", "--porcelain"), "");
  assertTemporaryWorkRemoved(fixture);
});

test("apply from a default-branch helper invokes the tagged installer, not the branch installer", async (t) => {
  const fixture = await pinnedReleaseFixture(t);
  const before = targetState(fixture.target);

  const result = applyFrom(fixture, fixture.source);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Outcome: installed ${fixture.version}`));
  assert.equal(readFileSync(fixture.leak, "utf8"), "helper\n");
  assertInstalledRelease(fixture, fixture.source, fixture.version, before);
  assertTemporaryWorkRemoved(fixture);
});

for (const options of [[], ["--force"]]) {
  const mode = options.length ? "forced" : "ordinary";
  test(`${mode} apply --checkout refuses a different HEAD without repinning or writing`, async (t) => {
    const fixture = await pinnedReleaseFixture(t);
    const before = targetState(fixture.target);

    const result = applyFrom(fixture, fixture.source, [
      "--checkout",
      fixture.source,
      ...options,
    ]);

    assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
    assert.ok(
      result.stderr.includes(
        `Checkout HEAD ${fixture.branchHead} is not the pinned latest ${fixture.commit}; not replacing inspected files.`,
      ),
      result.stderr,
    );
    assert.deepEqual(targetState(fixture.target), before);
    assert.equal(
      gitText(fixture.source, "rev-parse", "HEAD"),
      fixture.branchHead,
    );
    assert.equal(gitText(fixture.source, "status", "--porcelain"), "");
    assert.equal(readFileSync(fixture.leak, "utf8"), "helper\n");
    assert.equal(readFileSync(fixture.trace, "utf8"), "");
    assertTemporaryWorkRemoved(fixture);
  });
}

const driftCases = [
  {
    name: "untracked shipped file",
    path: "Distribution/src/skills/dough-update/untracked-candidate.md",
    change: (/** @type {string} */ path) =>
      writeFileSync(path, "Local candidate.\n"),
  },
  {
    name: "edited shipped file",
    path: "Distribution/src/skills/dough-update/SKILL.md",
    change: (/** @type {string} */ path) =>
      appendFileSync(path, "Local edit.\n"),
  },
];

for (const drift of driftCases) {
  for (const options of [[], ["--force"]]) {
    const mode = options.length ? "forced" : "ordinary";
    test(`${mode} apply --checkout refuses an ${drift.name} without writes`, async (t) => {
      const fixture = await pinnedReleaseFixture(t);
      const snapshot = join(fixture.directory, "snapshot");
      fetchPinnedSnapshot(fixture, snapshot);
      drift.change(join(snapshot, drift.path));
      const before = targetState(fixture.target);
      const checkoutBefore = gitText(snapshot, "status", "--porcelain");

      const result = applyFrom(fixture, snapshot, [
        "--checkout",
        snapshot,
        ...options,
      ]);

      assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
      assert.ok(
        result.stderr.includes("differs from its tagged shipped directory"),
        result.stderr,
      );
      assert.ok(result.stderr.includes(drift.path), result.stderr);
      assert.deepEqual(targetState(fixture.target), before);
      assert.equal(gitText(snapshot, "rev-parse", "HEAD"), fixture.commit);
      assert.equal(gitText(snapshot, "status", "--porcelain"), checkoutBefore);
      assert.equal(readFileSync(fixture.leak, "utf8"), "");
      assert.equal(readFileSync(fixture.trace, "utf8"), "");
      assertTemporaryWorkRemoved(fixture);
    });
  }
}

test("apply --checkout installs after the pinned snapshot's shipped files are restored", async (t) => {
  const fixture = await pinnedReleaseFixture(t);
  const snapshot = join(fixture.directory, "snapshot");
  fetchPinnedSnapshot(fixture, snapshot);
  for (const drift of driftCases) drift.change(join(snapshot, drift.path));
  rmSync(join(snapshot, driftCases[0].path));
  gitText(snapshot, "restore", "--", driftCases[1].path);
  const before = targetState(fixture.target);

  const result = applyFrom(fixture, snapshot, ["--checkout", snapshot]);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Outcome: installed ${fixture.version}`));
  assertInstalledRelease(fixture, fixture.source, fixture.version, before);
  assertTemporaryWorkRemoved(fixture);
});
