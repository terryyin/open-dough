// @ts-check
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { symlinkSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { makeMe } from "../support/makeMe.mjs";
import { materializeLocalCheckout } from "../support/repository-fixture.mjs";
import {
  applyRelease,
  assertInstalledRelease,
  assertTemporaryWorkRemoved,
  releaseCommand,
  smallReleaseFixture,
  targetState,
} from "../support/small-release-fixture.mjs";

/**
 * A previous release and the highest release, with an optional stated
 * disagreement in the highest tag's own metadata.
 * @param {import("../support/small-release-fixture.mjs").SmallReleaseFixture} fixture
 * @param {Record<string, string>} [highestFiles]
 */
async function taggedSource(fixture, highestFiles) {
  const { request, directory } = fixture;
  return materializeLocalCheckout(
    undefined,
    makeMe.aRepository
      .withRevision("previous", {
        backlog: null,
        release: makeMe.aRelease
          .withInstallPayload(request)
          .with({
            version: "0.1.2",
            taggedAt: "2026-09-01T00:00:00",
            marker: "previous",
          })
          .please(),
      })
      .withRevision("highest", {
        release: makeMe.aRelease
          .withInstallPayload(request)
          .with({
            version: "0.1.10",
            taggedAt: "2020-01-01T00:00:00",
            marker: "highest",
          })
          .please(),
        files: highestFiles,
      })
      .withRevision("unreleased", {
        files: {
          VERSION: "0.9.9\n",
          "Distribution/src/skills/dough-update/SKILL.md":
            "Unreleased default-branch guidance.\n",
        },
      })
      .please(),
    { at: join(directory, "tagged source") },
  );
}

test("apply --url installs the selected tagged payload in both native roots and records the physical source", async (t) => {
  const fixture = smallReleaseFixture(t);
  const { integration, revisions } = await taggedSource(fixture);
  const alias = join(fixture.directory, "source alias");
  symlinkSync(integration, alias, "dir");
  const before = targetState(fixture.target);

  const result = applyRelease(fixture, alias);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Source: ${alias}\n`));
  assert.ok(
    result.stdout.includes(`Release: v0.1.10 (commit ${revisions.highest})\n`),
  );
  assert.ok(result.stdout.includes("Outcome: installed 0.1.10"));
  assertInstalledRelease(fixture, integration, "0.1.10", before);
  assertTemporaryWorkRemoved(fixture);
});

for (const entry of [
  { platform: "cursor", relativeSource: true },
  { platform: "claude", relativeSource: false },
]) {
  test(`the selected release installer records the same physical source through ${entry.platform} (${entry.relativeSource ? "relative" : "absolute"} source)`, async (t) => {
    const fixture = smallReleaseFixture(t);
    const { integration } = await taggedSource(fixture);
    const inspected = join(fixture.directory, "inspected release");
    execFileSync(
      "git",
      [
        "clone",
        "--quiet",
        "--depth",
        "1",
        "--branch",
        "v0.1.10",
        `file://${integration}`,
        inspected,
      ],
      {
        env: process.env,
        stdio: "pipe",
      },
    );
    const before = targetState(fixture.target);

    const result = releaseCommand(
      fixture,
      [
        "--target",
        fixture.target,
        "--source",
        entry.relativeSource
          ? relative(fixture.directory, integration)
          : integration,
        "--platform",
        entry.platform,
      ],
      join(inspected, "install.sh"),
    );

    assert.equal(result.status, 0, result.stderr);
    assertInstalledRelease(fixture, integration, "0.1.10", before);
    assertTemporaryWorkRemoved(fixture);
  });
}

/** @param {import("../support/small-release-fixture.mjs").SmallReleaseFixture} fixture
 * @param {string} source @param {string} message @param {string} [diagnostic]
 */
function assertRefusedWithoutChanges(fixture, source, message, diagnostic) {
  const before = targetState(fixture.target);

  const result = applyRelease(fixture, source);

  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.ok(result.stderr.includes(message), result.stderr);
  if (diagnostic) assert.ok(result.stderr.includes(diagnostic), result.stderr);
  assert.ok(!result.stdout.includes("Outcome: installed"), result.stdout);
  assert.deepEqual(targetState(fixture.target), before);
  assertTemporaryWorkRemoved(fixture);
}

test("an unreachable source refuses without target changes or temporary checkout", (t) => {
  const fixture = smallReleaseFixture(t);
  const missing = join(fixture.directory, "missing.git");
  assertRefusedWithoutChanges(
    fixture,
    missing,
    `Failed to fetch tags from ${missing}`,
  );
});

test("a source without numeric release tags refuses without target changes or temporary checkout", async (t) => {
  const fixture = smallReleaseFixture(t);
  const { integration } = await materializeLocalCheckout(
    undefined,
    makeMe.aRepository
      .withRevision("branch only", {
        backlog: null,
        files: { VERSION: "0.1.0\n" },
        tags: ["not-a-release", "v1.2.3-rc.1"],
      })
      .please(),
    { at: join(fixture.directory, "branch only") },
  );
  assertRefusedWithoutChanges(
    fixture,
    integration,
    `No numeric release tags in ${integration}`,
  );
});

for (const [metadata, files, diagnostic] of [
  [
    "mismatched VERSION",
    { VERSION: "0.1.9\n", "CHANGELOG.md": "## 0.1.9 - 2026-09-06\n" },
    undefined,
  ],
  [
    "mismatched changelog",
    { "CHANGELOG.md": "## 0.1.9 - 2026-09-06\n" },
    "Missing dated changelog entry for 0.1.10",
  ],
  [
    "malformed VERSION",
    { VERSION: "0.1.10\nextra data\n" },
    "Malformed version file:",
  ],
]) {
  test(`the highest tag with ${metadata} refuses without fallback, target changes or temporary checkout`, async (t) => {
    const fixture = smallReleaseFixture(t);
    const { integration } = await taggedSource(fixture, files);
    assertRefusedWithoutChanges(
      fixture,
      integration,
      "Highest release v0.1.10 is invalid; not falling back to another release or branch.",
      diagnostic,
    );
  });
}
