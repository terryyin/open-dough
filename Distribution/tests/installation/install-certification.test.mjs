// @ts-check
import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { installPayload } from "../../src/install/open-dough-install-payload.mjs";
import { makeMe } from "../support/releaseMakeMe.mjs";

/** @param {import("node:test").TestContext} t */
function privateDirectory(t) {
  const directory = realpathSync(
    mkdtempSync(join(tmpdir(), "install-certification-")),
  );
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}
/** @param {string} destination */
function previousRecords(destination) {
  writeFileSync(join(destination, "SOURCE"), "previous source\n");
  writeFileSync(join(destination, "VERSION"), "previous version\n");
}
/** @param {string} destination */
function assertPreviousRecords(destination) {
  assert.equal(
    readFileSync(join(destination, "SOURCE"), "utf8"),
    "previous source\n",
  );
  assert.equal(
    readFileSync(join(destination, "VERSION"), "utf8"),
    "previous version\n",
  );
}

/** @param {import("../../src/install/open-dough-install-payload.mjs").InstallResult} result @param {string} platform @param {string} reason */
function assertIncomplete(result, platform, reason) {
  assert.equal(result.outcome, "installation");
  const failure = result.roots.at(-1);
  assert.ok(failure);
  assert.equal(failure.outcome, "failed");
  assert.equal(failure.status, 1);
  assert.equal(failure.native.platform, platform);
  assert.equal(
    failure.message,
    `${platform}: ${reason} Installed files may be incomplete. The last successful record was left unchanged. Recover with an explicit --force reinstall.`,
  );
}

test("a failed second copy keeps previous records and later managed files", (t) => {
  const { request } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(privateDirectory(t))
    .please();
  const { root, destination } = request.roots[0];
  previousRecords(destination);
  const first = join(root, "dough-guide/SKILL.md");
  const second = join(root, "dough-guide/references/notes.md");
  const later = join(root, "dough-update/SKILL.md");
  for (const file of [first, second, later])
    writeFileSync(file, "client bytes\n");
  chmodSync(second, 0o444);
  const result = installPayload({ ...request, mode: "forced" });
  assertIncomplete(result, "codex", "Copy failed after replacement started.");
  assert.equal(readFileSync(first, "utf8"), "The published guide.\n");
  assert.equal(readFileSync(second, "utf8"), "client bytes\n");
  assert.equal(readFileSync(later, "utf8"), "client bytes\n");
  assertPreviousRecords(destination);
});

test("different bytes after copying refuse certification", (t) => {
  const { request } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(privateDirectory(t))
    .please();
  const { root, destination } = request.roots[0];
  previousRecords(destination);
  const first = join(root, "dough-guide/SKILL.md");
  const second = join(root, "dough-guide/references/notes.md");
  unlinkSync(second);
  linkSync(first, second);
  const result = installPayload({ ...request, mode: "forced" });
  assertIncomplete(result, "codex", "Installed payload verification failed.");
  assert.equal(readFileSync(first, "utf8"), "Published reference.\n");
  assertPreviousRecords(destination);
});

test("a read-only VERSION in the second root preserves its records after the first root succeeds", (t) => {
  const { request } = makeMe.anInstallRelease
    .withCurrentRoots()
    .in(privateDirectory(t))
    .please();
  for (const { destination } of request.roots) previousRecords(destination);
  const [first, second] = request.roots;
  chmodSync(join(second.destination, "VERSION"), 0o444);
  const result = installPayload({ ...request, mode: "forced" });
  assertIncomplete(
    result,
    "claude",
    "Failed to write installation records after replacement started.",
  );
  assert.equal(result.outcome, "installation");
  assert.deepEqual(
    result.roots.map(({ action, outcome }) => [action, outcome]),
    [
      ["replace", "completed"],
      ["replace", "failed"],
    ],
  );
  assert.equal(
    readFileSync(join(first.destination, "VERSION"), "utf8"),
    "1.2.3\n",
  );
  assert.equal(
    readFileSync(join(first.destination, "SOURCE"), "utf8"),
    `${request.recordedSource}\n`,
  );
  assertPreviousRecords(second.destination);
});

test("a fresh destination with an unwritable VERSION gains no SOURCE", (t) => {
  const { request } = makeMe.anInstallRelease.in(privateDirectory(t)).please();
  const { destination } = request.roots[0];
  mkdirSync(destination, { recursive: true });
  writeFileSync(join(destination, "VERSION"), "unwritable version\n", {
    mode: 0o444,
  });
  const result = installPayload({ ...request, mode: "forced" });
  assertIncomplete(
    result,
    "codex",
    "Failed to write installation records after replacement started.",
  );
  assert.equal(existsSync(join(destination, "SOURCE")), false);
  assert.equal(
    readFileSync(join(destination, "VERSION"), "utf8"),
    "unwritable version\n",
  );
});
