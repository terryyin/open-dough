// @ts-check
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeMe } from "./makeMe.mjs";
import {
  commitDeclaredRevision,
  materializeLocalCheckout,
} from "./repository-fixture.mjs";
import { tagRevision } from "./repository-history.mjs";
import { applyRelease, smallReleaseFixture } from "./small-release-fixture.mjs";

/** @typedef {import("./small-release-fixture.mjs").SmallReleaseFixture} SmallReleaseFixture */

export const releaseHelperPath =
  "Distribution/src/install/open-dough-release.sh";

/** @param {string} checkout @param {string[]} args */
export function gitText(checkout, ...args) {
  return execFileSync("git", ["-C", checkout, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

/** @param {SmallReleaseFixture} fixture @param {string} version */
function releaseAt(fixture, version) {
  return makeMe.aRelease
    .withInstallPayload(fixture.request)
    .with({
      version,
      taggedAt: "2026-09-06T12:00:00",
      marker: `payload-${version}`,
    })
    .please();
}

/** An inert test sentinel in an alternate script, preserving its normal body.
 * @param {string} path @param {"helper" | "installer"} label */
function withExecutionMarker(path, label) {
  const original = readFileSync(path, "utf8");
  return original.replace(
    /^(#![^\n]*\n)/,
    `$1if [[ -n "\${OPEN_DOUGH_BOOTSTRAP_LEAK:-}" ]]; then\n  printf '%s\\n' '${label}' >> "\${OPEN_DOUGH_BOOTSTRAP_LEAK}"\nfi\n`,
  );
}

/** A tiny annotated release, then a branch-only revision whose executable
 * entries can report their invocation to the fixture's own sentinel.
 * @param {import("node:test").TestContext} t */
export async function pinnedReleaseFixture(t) {
  const fixture = smallReleaseFixture(t);
  const version = "0.1.10";
  const release = releaseAt(fixture, version);
  const source = await materializeLocalCheckout(
    undefined,
    makeMe.aRepository
      .withRevision("latest", { backlog: null, release })
      .withRevision("default branch", {
        files: {
          [releaseHelperPath]: withExecutionMarker(
            join(fixture.directory, "release", releaseHelperPath),
            "helper",
          ),
          "install.sh": withExecutionMarker(
            join(fixture.directory, "release", "install.sh"),
            "installer",
          ),
        },
      })
      .please(),
    { at: join(fixture.directory, "tagged source") },
  );
  const leak = join(fixture.directory, "bootstrap.leak");
  writeFileSync(leak, "");
  const trace = join(fixture.directory, "apply.trace");
  writeFileSync(trace, "");
  return {
    ...fixture,
    source: source.integration,
    selectedTag: `v${version}`,
    version,
    commit: source.revisions.latest,
    branchHead: source.revisions["default branch"],
    leak,
    trace,
    env: { OPEN_DOUGH_BOOTSTRAP_LEAK: leak, OPEN_DOUGH_TRACE: trace },
  };
}

/** @typedef {Awaited<ReturnType<typeof pinnedReleaseFixture>>} PinnedReleaseFixture */

/** Fetch the fixture's known tagged commit by object ID, as in the guide.
 * @param {PinnedReleaseFixture} fixture @param {string} snapshot */
export function fetchPinnedSnapshot(fixture, snapshot) {
  execFileSync("git", ["init", "--quiet", snapshot]);
  gitText(
    snapshot,
    "fetch",
    "--quiet",
    "--depth",
    "1",
    `file://${fixture.source}`,
    fixture.commit,
  );
  gitText(
    snapshot,
    "-c",
    "advice.detachedHead=false",
    "checkout",
    "--quiet",
    "--detach",
    "FETCH_HEAD",
  );
  assert.equal(gitText(snapshot, "rev-parse", "HEAD"), fixture.commit);
}

/** @param {PinnedReleaseFixture} fixture @param {string} version */
export async function publishNextRelease(fixture, version) {
  const revision = makeMe.aRepository
    .withRevision("after inspection", {
      backlog: null,
      release: releaseAt(fixture, version),
    })
    .please().revisions[0];
  await commitDeclaredRevision(fixture.source, revision);
  await tagRevision(fixture.source, revision);
}

/** @param {PinnedReleaseFixture} fixture @param {string} entryCheckout
 * @param {string[]} [options] */
export function applyFrom(fixture, entryCheckout, options = []) {
  return applyRelease(
    fixture,
    fixture.source,
    options,
    join(entryCheckout, releaseHelperPath),
    fixture.env,
  );
}
