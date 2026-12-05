import assert from "node:assert/strict";
import {
  mkdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import {
  apply,
  preflight,
  preflightDestinations,
  status,
} from "../../src/install/open-dough-register-hooks.mjs";
import {
  handlers,
  readFragment,
  settingsPath,
  settingsRelativePath,
  writeSettings,
} from "../helpers/host-hook-settings.mjs";
import {
  backdateTree,
  clientSettings,
  privateTarget,
  seedSettings,
  snapshotTree,
  sourceRoot,
} from "../helpers/register-host-hooks-fixture.mjs";
import { makeMe } from "../support/hostHookSettingsTestData.mjs";

/** @typedef {import("../helpers/host-hook-settings.mjs").Host} Host */

/** @param {import("node:test").TestContext} t */
function fixture(t) {
  const { targetRoot: fixtureRoot } = privateTarget(t);
  const targetRoot = join(fixtureRoot, "target");
  const outside = join(fixtureRoot, "outside");
  mkdirSync(outside);
  seedSettings(targetRoot, clientSettings);
  return { roots: { targetRoot, sourceRoot }, fixtureRoot, outside };
}

/** @param {ReturnType<typeof fixture>} setup @param {Host} host @param {import("../support/hostHookSettingsTestData.mjs").HookFragment} fragment */
function seedRegisteredFragment(setup, host, fragment) {
  writeSettings(
    setup.roots.targetRoot,
    host,
    makeMe
      .theHostHookSettings(host, clientSettings(host))
      .registeredWith(fragment)
      .please(),
  );
}

/** @param {ReturnType<typeof fixture>} setup @param {Host} host @param {string} code @param {string} detail */
function assertRefused(setup, host, code, detail) {
  const { roots, fixtureRoot } = setup;
  backdateTree(fixtureRoot);
  const before = snapshotTree(fixtureRoot);
  const unsafe = code === "unsafe-hooks-destination";
  const path = settingsRelativePath(host);
  for (const operation of [preflightDestinations, preflight, status, apply]) {
    const result = operation(roots);
    assert.deepEqual(
      snapshotTree(fixtureRoot),
      before,
      `${operation.name} left target and outside unwritten`,
    );
    if (operation === preflightDestinations && !unsafe) {
      assert.deepEqual(
        result,
        { outcome: "complete" },
        "destinations are safe",
      );
      continue;
    }
    assert.equal(result.outcome, "refused", operation.name);
    assert.equal(result.code, code, operation.name);
    assert.ok(result.message.includes(code), result.message);
    assert.ok(result.message.includes(path), result.message);
    assert.ok(result.message.includes(detail), result.message);
    if (operation === apply)
      assert.deepEqual("hosts" in result && result.hosts, []);
  }
}

for (const host of /** @type {const} */ (["cursor", "claude"])) {
  test(`refuses malformed ${host} JSON without writes`, (t) => {
    const setup = fixture(t);
    writeFileSync(settingsPath(setup.roots.targetRoot, host), "not-json{");
    assertRefused(setup, host, "malformed-hooks-settings", "not valid JSON");
  });
}

test("refuses a non-object hooks value without writes", (t) => {
  const setup = fixture(t);
  const settings = { ...clientSettings("claude"), hooks: [] };
  writeFileSync(
    settingsPath(setup.roots.targetRoot, "claude"),
    JSON.stringify(settings),
  );
  assertRefused(
    setup,
    "claude",
    "unsupported-existing-hooks",
    "hooks value is not a JSON object",
  );
});

test("refuses an edited managed timeout while other hosts are mergeable", (t) => {
  const setup = fixture(t);
  const fragment = readFragment(sourceRoot, "cursor");
  fragment.hooks.stop[0].timeout = 99;
  seedRegisteredFragment(setup, "cursor", fragment);
  assertRefused(
    setup,
    "cursor",
    "conflicting-managed-hooks",
    "modified Open Dough handler",
  );
});

for (const host of /** @type {const} */ (["cursor", "claude"])) {
  for (const [label, suffix] of [
    ["space", " --local"],
    ["tab", "\t--local"],
    ["shell separator", "; true"],
  ]) {
    test(`refuses locally extended ${host} managed command after ${label}`, (t) => {
      const setup = fixture(t);
      const fragment = readFragment(sourceRoot, host);
      const event = host === "cursor" ? "stop" : "Stop";
      const managed = handlers(fragment, host, event)[0];
      assert.equal(typeof managed.command, "string");
      managed.command += suffix;
      seedRegisteredFragment(setup, host, fragment);
      assertRefused(
        setup,
        host,
        "conflicting-managed-hooks",
        "modified Open Dough handler",
      );
    });
  }
}

test("refuses duplicate exact managed entries without writes", (t) => {
  const setup = fixture(t);
  const fragment = readFragment(sourceRoot, "cursor");
  fragment.hooks.stop.push(structuredClone(fragment.hooks.stop[0]));
  seedRegisteredFragment(setup, "cursor", fragment);
  assertRefused(
    setup,
    "cursor",
    "conflicting-managed-hooks",
    "duplicate Open Dough handlers",
  );
});

test("refuses a managed Claude handler under a narrower matcher", (t) => {
  const setup = fixture(t);
  const fragment = readFragment(sourceRoot, "claude");
  fragment.hooks.PostToolUse[0].matcher = "Read";
  seedRegisteredFragment(setup, "claude", fragment);
  assertRefused(
    setup,
    "claude",
    "conflicting-managed-hooks",
    "changes the matcher scope",
  );
});

for (const host of /** @type {const} */ (["cursor", "claude"])) {
  test(`refuses a linked ${host} settings file and preserves its outside destination`, (t) => {
    const setup = fixture(t);
    const path = settingsPath(setup.roots.targetRoot, host);
    const outsideFile = join(setup.outside, "settings.json");
    renameSync(path, outsideFile);
    symlinkSync(outsideFile, path);
    assertRefused(setup, host, "unsafe-hooks-destination", "uses a symlink");
  });

  test(`refuses a dangling ${host} settings link without creating its destination`, (t) => {
    const setup = fixture(t);
    const path = settingsPath(setup.roots.targetRoot, host);
    rmSync(path);
    symlinkSync(join(setup.outside, "missing-settings.json"), path);
    assertRefused(setup, host, "unsafe-hooks-destination", "uses a symlink");
  });
}

test("refuses a dangling Claude settings parent without creating its destination", (t) => {
  const setup = fixture(t);
  const parent = dirname(settingsPath(setup.roots.targetRoot, "claude"));
  renameSync(parent, join(setup.outside, "preserved-claude-directory"));
  symlinkSync(join(setup.outside, "missing-directory"), parent, "dir");
  assertRefused(setup, "claude", "unsafe-hooks-destination", "uses a symlink");
});
