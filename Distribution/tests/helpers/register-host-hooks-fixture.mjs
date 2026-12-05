import assert from "node:assert/strict";
import {
  existsSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  utimesSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  preflight,
  preflightDestinations,
  status,
} from "../../src/install/open-dough-register-hooks.mjs";
import { makeMe } from "../support/hostHookSettingsTestData.mjs";
import {
  readFragments,
  readSettings,
  settingsPath,
  settingsRelativePath,
  writeSettings,
} from "./host-hook-settings.mjs";

/** @typedef {import("./host-hook-settings.mjs").Host} Host */
/** @typedef {import("./host-hook-settings.mjs").HostSettings} HostSettings */
/** @typedef {import("../../src/install/open-dough-register-hooks.mjs").Roots} Roots */
/** @typedef {{bytes: Buffer, mtimeMs: number} | null} FileState */

export const sourceRoot = fileURLToPath(new URL("../../../", import.meta.url));
export const hosts = /** @type {const} */ (["codex", "cursor", "claude"]);
const fragments = readFragments(sourceRoot);

/** @param {Host} host */
export function managedFragments(host) {
  return fragments[host].map((fragment) => {
    assert.ok(fragment, `missing ${host} fragment in the shipped source`);
    return fragment;
  });
}

/** @param {import("node:test").TestContext} t @returns {Roots} */
export function privateTarget(t) {
  const targetRoot = mkdtempSync(join(tmpdir(), "register-host-hooks-"));
  t.after(() => rmSync(targetRoot, { recursive: true, force: true }));
  return { targetRoot, sourceRoot };
}

/** @param {Host} host @returns {HostSettings} */
export function clientSettings(host) {
  return makeMe.hostHookSettings.forHost(host).withClientHandlers().please();
}

/** @param {Host} host @returns {HostSettings} */
export function manualRegistration(host) {
  return makeMe
    .theHostHookSettings(host, clientSettings(host))
    .registeredWith(...managedFragments(host))
    .please();
}

/** @param {string} target @param {(host: Host) => HostSettings} settingsFor */
export function seedSettings(target, settingsFor) {
  for (const host of hosts) writeSettings(target, host, settingsFor(host));
}

/** @typedef {{path: string, mtimeMs: number} & ({type: "file", bytes: Buffer} | {type: "link", destination: string} | {type: "directory"})} EntryState */

/** Traverse only directory entries in the private fixture, never follow links.
 * @param {string} path
 * @returns {Generator<{path: string, stat: import("node:fs").Stats}>}
 */
function* treeEntries(path) {
  const stat = lstatSync(path);
  yield { path, stat };
  if (stat.isDirectory()) {
    for (const child of readdirSync(path).sort()) {
      yield* treeEntries(join(path, child));
    }
  }
}

/** @param {string} path */
function backdateFile(path) {
  assert.ok(lstatSync(path).isFile());
  utimesSync(path, 1577836800, 1577836800);
}

/** @param {string} path */
function regularFileState(path) {
  const stat = lstatSync(path);
  assert.ok(stat.isFile());
  return { bytes: readFileSync(path), mtimeMs: stat.mtimeMs };
}

/** @param {string} root */
export function backdateTree(root) {
  for (const { path, stat } of treeEntries(root)) {
    if (stat.isFile()) backdateFile(path);
  }
}

/** @param {string} root @returns {EntryState[]} */
export function snapshotTree(root) {
  return Array.from(treeEntries(root), ({ path, stat }) => {
    if (stat.isSymbolicLink()) {
      return {
        path,
        mtimeMs: stat.mtimeMs,
        type: "link",
        destination: readlinkSync(path),
      };
    }
    if (stat.isDirectory()) {
      return { path, mtimeMs: stat.mtimeMs, type: "directory" };
    }
    return { path, type: "file", ...regularFileState(path) };
  });
}

/** @param {string} target @returns {Record<Host, FileState>} */
export function snapshotSettings(target) {
  /** @param {Host} host */
  function state(host) {
    const path = settingsPath(target, host);
    return existsSync(path) ? regularFileState(path) : null;
  }
  return {
    codex: state("codex"),
    cursor: state("cursor"),
    claude: state("claude"),
  };
}

/** @param {string} target */
export function backdateSettings(target) {
  for (const host of hosts) {
    const path = settingsPath(target, host);
    if (existsSync(path)) backdateFile(path);
  }
}

/** @param {Roots} roots @param {"complete" | "repair"} outcome */
export function assertReadOnlyStatus(roots, outcome) {
  const before = snapshotSettings(roots.targetRoot);
  assert.deepEqual(preflightDestinations(roots), { outcome: "complete" });
  assert.deepEqual(snapshotSettings(roots.targetRoot), before);
  assert.deepEqual(preflight(roots), { outcome });
  assert.deepEqual(snapshotSettings(roots.targetRoot), before);
  assert.deepEqual(status(roots), { outcome });
  assert.deepEqual(snapshotSettings(roots.targetRoot), before);
}

/** @param {Host[]} written */
export function expectedApply(written) {
  return {
    outcome: "complete",
    hosts: hosts.map((host) => ({
      host,
      relativePath: settingsRelativePath(host),
      outcome: written.includes(host) ? "written" : "skipped",
    })),
  };
}

/** @param {Record<Host, FileState>} before @param {Record<Host, FileState>} after @param {Host[]} written */
export function assertOnlyWritten(before, after, written) {
  for (const host of hosts) {
    if (written.includes(host)) {
      assert.notDeepEqual(
        after[host]?.bytes,
        before[host]?.bytes,
        `${host} bytes did not change`,
      );
      assert.notEqual(
        after[host]?.mtimeMs,
        before[host]?.mtimeMs,
        `${host} mtime did not change`,
      );
    } else {
      assert.deepEqual(
        after[host],
        before[host],
        `${host} settings were rewritten`,
      );
    }
  }
}

/** @param {Host} host @param {HostSettings} client */
export function expectedRegisteredSettings(host, client) {
  const expected = structuredClone(client);
  for (const fragment of managedFragments(host)) {
    for (const [event, entries] of Object.entries(fragment.hooks)) {
      expected.hooks[event] = [...(expected.hooks[event] ?? []), ...entries];
    }
    if (
      host === "cursor" &&
      fragment.version !== undefined &&
      expected.version === undefined
    ) {
      expected.version = fragment.version;
    }
  }
  return expected;
}

/** @param {string} target @param {(host: Host) => HostSettings} clientFor */
export function assertRegistration(target, clientFor) {
  for (const host of hosts) {
    assert.deepEqual(
      readSettings(target, host),
      expectedRegisteredSettings(host, clientFor(host)),
      `${host} registration`,
    );
  }
}
