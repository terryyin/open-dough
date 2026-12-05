// Test-side JSON and native host-shape access; no production merge decisions.
import fs from "node:fs";

/** @typedef {"codex" | "cursor" | "claude"} Host */
/** @typedef {import("../support/hostHookSettingsTestData.mjs").HostSettings} HostSettings */
/** @typedef {import("../support/hostHookSettingsTestData.mjs").HookFragment} HookFragment */
/** @typedef {import("../support/hostHookSettingsTestData.mjs").HookEntry} HookEntry */

/** @param {string} path @returns {unknown} */
export const readJson = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
/** @param {Host} host */
export const settingsRelativePath = (host) =>
  `.${host}/${host === "claude" ? "settings" : "hooks"}.json`;
/** @param {string} target @param {Host} host */
export const settingsPath = (target, host) =>
  `${target}/${settingsRelativePath(host)}`;

/** @param {string} target @param {Host} host @param {HostSettings} settings */
export function writeSettings(target, host, settings) {
  fs.mkdirSync(`${target}/.${host}`, { recursive: true });
  fs.writeFileSync(
    settingsPath(target, host),
    `${JSON.stringify(settings, null, 2)}\n`,
  );
}

/** @param {string} target @param {Host} host @returns {HostSettings} */
export function readSettings(target, host) {
  return /** @type {HostSettings} */ (readJson(settingsPath(target, host)));
}

/** @param {string} root @param {"cursor" | "claude"} host @returns {HookFragment} */
export function readFragment(root, host) {
  return /** @type {HookFragment} */ (
    readJson(
      `${root}/Distribution/src/skills/dough-execute-plan/assets/${host}-hooks.json`,
    )
  );
}

/** @param {string} root @param {Host} host @returns {HookFragment | null} */
function readGuardFragment(root, host) {
  const path = `${root}/Distribution/src/skills/dough-product-backlog/assets/${host}-hooks-guard.json`;
  return fs.existsSync(path)
    ? /** @type {HookFragment} */ (readJson(path))
    : null;
}

/** @param {string} root */
export function readFragments(root) {
  return {
    codex: [readGuardFragment(root, "codex")],
    cursor: [readFragment(root, "cursor"), readGuardFragment(root, "cursor")],
    claude: [readFragment(root, "claude"), readGuardFragment(root, "claude")],
  };
}

/** @param {HookFragment} settings @param {Host} host @param {string} event @returns {HookEntry[]} */
export function handlers(settings, host, event) {
  const entries = settings.hooks?.[event] ?? [];
  return host === "cursor"
    ? entries
    : entries.flatMap((wrapper) => wrapper?.hooks ?? []);
}
