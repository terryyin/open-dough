import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import test from "node:test";
import { apply } from "../../src/install/open-dough-register-hooks.mjs";
import { makeMe } from "../support/hostHookSettingsTestData.mjs";
import {
  handlers,
  readFragment,
  readSettings,
  settingsPath,
  writeSettings,
} from "../helpers/host-hook-settings.mjs";
import {
  assertOnlyWritten,
  assertReadOnlyStatus,
  assertRegistration,
  backdateSettings,
  clientSettings,
  expectedApply,
  hosts,
  manualRegistration,
  privateTarget,
  seedSettings,
  snapshotSettings,
  sourceRoot,
} from "../helpers/register-host-hooks-fixture.mjs";

/** @param {import("../helpers/host-hook-settings.mjs").Host} host */
function emptySettings(host) {
  return makeMe.hostHookSettings.forHost(host).please();
}

/** @param {unknown} value @returns {unknown} */
function reverseObjectKeys(value) {
  if (Array.isArray(value)) return value.map(reverseObjectKeys);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([key, nested]) => [key, reverseObjectKeys(nested)]),
  );
}

test("empty target registers every host, then leaves complete settings unwritten", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  assertReadOnlyStatus(roots, "repair");
  const before = snapshotSettings(targetRoot);
  assert.deepEqual(apply(roots), expectedApply([...hosts]));
  assertOnlyWritten(before, snapshotSettings(targetRoot), [...hosts]);
  assertRegistration(targetRoot, emptySettings);

  backdateSettings(targetRoot);
  const registered = snapshotSettings(targetRoot);
  assertReadOnlyStatus(roots, "complete");
  assert.deepEqual(apply(roots), expectedApply([]));
  assert.deepEqual(snapshotSettings(targetRoot), registered);
});

test("registers managed entries once beside unrelated handlers and matcher siblings", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  seedSettings(targetRoot, clientSettings);
  backdateSettings(targetRoot);
  const before = snapshotSettings(targetRoot);
  assertReadOnlyStatus(roots, "repair");
  assert.deepEqual(apply(roots), expectedApply([...hosts]));
  assertOnlyWritten(before, snapshotSettings(targetRoot), [...hosts]);
  assertRegistration(targetRoot, clientSettings);
  assertReadOnlyStatus(roots, "complete");
});

/** @param {import("../../src/install/open-dough-register-hooks.mjs").Roots} roots */
function assertAdoptedUnwritten(roots) {
  const { targetRoot } = roots;
  backdateSettings(targetRoot);
  const before = snapshotSettings(targetRoot);
  assertReadOnlyStatus(roots, "complete");
  assert.deepEqual(apply(roots), expectedApply([]));
  assert.deepEqual(snapshotSettings(targetRoot), before);
  assertRegistration(targetRoot, clientSettings);
}

test("adopts exact manual entries without rewriting settings", (t) => {
  const roots = privateTarget(t);
  seedSettings(roots.targetRoot, manualRegistration);
  assertAdoptedUnwritten(roots);
});

test("adopts exact compact reordered entries without rewriting settings", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  seedSettings(targetRoot, manualRegistration);
  for (const host of hosts) {
    writeFileSync(
      settingsPath(targetRoot, host),
      JSON.stringify(reverseObjectKeys(readSettings(targetRoot, host))),
    );
  }
  assertAdoptedUnwritten(roots);
});

/**
 * @param {import("../../src/install/open-dough-register-hooks.mjs").Roots} roots
 * @param {(host: import("../helpers/host-hook-settings.mjs").Host) => import("../helpers/host-hook-settings.mjs").HostSettings} clientFor
 */
function assertCursorRepair(roots, clientFor) {
  const { targetRoot } = roots;
  backdateSettings(targetRoot);
  const before = snapshotSettings(targetRoot);
  assertReadOnlyStatus(roots, "repair");
  assert.deepEqual(apply(roots), expectedApply(["cursor"]));
  assertOnlyWritten(before, snapshotSettings(targetRoot), ["cursor"]);
  assertRegistration(targetRoot, clientFor);
  assertReadOnlyStatus(roots, "complete");
  backdateSettings(targetRoot);
  const repaired = snapshotSettings(targetRoot);
  assert.deepEqual(apply(roots), expectedApply([]));
  assert.deepEqual(snapshotSettings(targetRoot), repaired);
}

test("repairs missing Cursor entry while other hosts stay unwritten", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  seedSettings(targetRoot, manualRegistration);
  const cursor = readSettings(targetRoot, "cursor");
  const managedStop = readFragment(sourceRoot, "cursor").hooks.stop[0];
  cursor.hooks.stop = cursor.hooks.stop.filter(
    (entry) => entry.command !== managedStop.command,
  );
  writeSettings(targetRoot, "cursor", cursor);
  assertCursorRepair(roots, clientSettings);
});

test("repairs missing Cursor file while other hosts stay unwritten", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  seedSettings(targetRoot, manualRegistration);
  rmSync(settingsPath(targetRoot, "cursor"));
  assertCursorRepair(roots, (host) =>
    host === "cursor" ? emptySettings(host) : clientSettings(host),
  );
});

for (const host of /** @type {const} */ (["cursor", "claude"])) {
  test(`preserves similarly named unmanaged ${host} command beside managed entry`, (t) => {
    const roots = privateTarget(t);
    const { targetRoot } = roots;
    const event = host === "cursor" ? "stop" : "Stop";
    const managedCommand = handlers(
      readFragment(sourceRoot, host),
      host,
      event,
    )[0].command;
    assert.equal(typeof managedCommand, "string");
    const clientWithSimilar = makeMe
      .theHostHookSettings(host, clientSettings(host))
      .handling(event, { command: `${managedCommand}-extra`, timeout: 5 })
      .please();
    seedSettings(targetRoot, (entryHost) =>
      entryHost === host ? clientWithSimilar : clientSettings(entryHost),
    );
    backdateSettings(targetRoot);
    const before = snapshotSettings(targetRoot);
    assertReadOnlyStatus(roots, "repair");
    assert.deepEqual(apply(roots), expectedApply([...hosts]));
    assertOnlyWritten(before, snapshotSettings(targetRoot), [...hosts]);
    assertRegistration(targetRoot, (entryHost) =>
      entryHost === host ? clientWithSimilar : clientSettings(entryHost),
    );
    assertReadOnlyStatus(roots, "complete");
  });
}

/** @param {string} targetRoot @param {number} timeout */
function seedFormerWake(targetRoot, timeout) {
  seedSettings(targetRoot, manualRegistration);
  const formerWake = {
    command:
      'node "$CLAUDE_PROJECT_DIR/.claude/skills/dough-execute-plan/scripts/ci-background-hook.mjs"',
    timeout,
    asyncRewake: true,
  };
  const claudeWithWake = makeMe
    .theHostHookSettings("claude", manualRegistration("claude"))
    .handling("Stop", formerWake)
    .please();
  writeSettings(targetRoot, "claude", claudeWithWake);
  backdateSettings(targetRoot);
  return claudeWithWake;
}

test("removes unchanged former Claude wake Stop entry", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  seedFormerWake(targetRoot, 610);
  const before = snapshotSettings(targetRoot);
  assertReadOnlyStatus(roots, "repair");
  assert.deepEqual(apply(roots), expectedApply(["claude"]));
  assertOnlyWritten(before, snapshotSettings(targetRoot), ["claude"]);
  for (const host of hosts) {
    assert.deepEqual(readSettings(targetRoot, host), manualRegistration(host));
  }
  assertReadOnlyStatus(roots, "complete");
});

test("preserves edited former Claude wake Stop entry", (t) => {
  const roots = privateTarget(t);
  const { targetRoot } = roots;
  const claudeWithWake = seedFormerWake(targetRoot, 900);
  const before = snapshotSettings(targetRoot);
  assertReadOnlyStatus(roots, "complete");
  assert.deepEqual(apply(roots), expectedApply([]));
  assertOnlyWritten(before, snapshotSettings(targetRoot), []);
  for (const host of hosts) {
    assert.deepEqual(
      readSettings(targetRoot, host),
      host === "claude" ? claudeWithWake : manualRegistration(host),
    );
  }
  assertReadOnlyStatus(roots, "complete");
});
