import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../support/releaseMakeMe.mjs";
import { makeMe as hookSettings } from "../support/hostHookSettingsTestData.mjs";
import {
  backdateTree,
  seedSettings,
  snapshotTree,
} from "../helpers/register-host-hooks-fixture.mjs";
import { settingsPath } from "../helpers/host-hook-settings.mjs";

test("a current small installation refuses malformed settings before reporting its payload current", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "current-malformed-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { release, target } = makeMe.anInstallRelease
    .withHostHookFragments()
    .withUnrelatedClientFiles()
    .in(directory)
    .please();
  seedSettings(target, (host) =>
    hookSettings.hostHookSettings.forHost(host).please(),
  );
  const install = () =>
    spawnSync(
      "/bin/bash",
      [join(release, "install.sh"), "--target", target, "--source", release],
      { cwd: directory, encoding: "utf8" },
    );
  const installed = install();
  assert.equal(installed.status, 0, installed.stderr);
  writeFileSync(settingsPath(target, "cursor"), "not-json\n");
  backdateTree(target);
  const before = snapshotTree(target);
  const refused = install();
  assert.equal(refused.status, 1, refused.stderr);
  assert.match(refused.stderr, /malformed-hooks-settings/);
  assert.doesNotMatch(
    refused.stdout,
    /already current; left unwritten/,
    "host preflight must precede payload execution",
  );
  assert.deepEqual(
    snapshotTree(target),
    before,
    "current payload, malformed settings and all mtimes unchanged",
  );
});

test("an unsafe entry in the small shipped source refuses before any client write", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "unsafe-install-source-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { release, target, request } = makeMe.anInstallRelease
    .in(directory)
    .please();
  const relative = "dough-update/linked-guidance.md";
  symlinkSync("SKILL.md", join(request.skills, relative));
  writeFileSync(join(target, "sentinel.txt"), "Do not change me.\n");
  backdateTree(target);
  const before = snapshotTree(target);
  const result = spawnSync(
    "/bin/bash",
    [
      join(release, "install.sh"),
      "--target",
      target,
      "--source",
      release,
      "--platform",
      "cursor",
    ],
    { cwd: directory, encoding: "utf8" },
  );
  assert.equal(result.status, 1, result.stderr);
  assert.ok(
    result.stderr.includes(`Unsafe shipped entry (symlink): ${relative}`),
    result.stderr,
  );
  assert.match(result.stderr, /Client payload is unreadable:/);
  assert.deepEqual(
    snapshotTree(target),
    before,
    "no host roots or other client writes",
  );
});
