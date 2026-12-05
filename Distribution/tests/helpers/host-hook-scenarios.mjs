import { makeMe } from "../support/hostHookSettingsTestData.mjs";
import {
  readFragment,
  readFragments,
  readSettings,
  writeSettings,
} from "./host-hook-settings.mjs";

function empty(target) {
  for (const [host, label] of [
    ["codex", "Codex"],
    ["cursor", "Cursor"],
    ["claude", "Claude"],
  ]) {
    writeSettings(
      target,
      host,
      makeMe.hostHookSettings
        .forHost(host)
        .with({ sentinel: `keep ${label} settings` })
        .please(),
    );
  }
}

function mergeable(target) {
  for (const host of ["codex", "cursor", "claude"]) {
    writeSettings(
      target,
      host,
      makeMe.hostHookSettings.forHost(host).withClientHandlers().please(),
    );
  }
}

function exact(target, root) {
  mergeable(target);
  const fragmentsByHost = readFragments(root);
  for (const [host, fragments] of Object.entries(fragmentsByHost)) {
    const settings = makeMe.theHostHookSettings(
      host,
      readSettings(target, host),
    );
    if (host === "cursor") settings.with({ version: fragments[0].version });
    writeSettings(target, host, settings.registeredWith(...fragments).please());
  }
}

function cursorStopRegistration(target, root) {
  const fragment = readFragment(root, "cursor");
  const settings = readSettings(target, "cursor");
  const expected = fragment.hooks.stop[0];
  const managed = settings.hooks.stop.find(
    (entry) => entry.command === expected.command,
  );
  return { settings, expected, managed };
}

function removeCursor(target, root) {
  const { settings, expected } = cursorStopRegistration(target, root);
  settings.hooks.stop = settings.hooks.stop.filter(
    (entry) => entry.command !== expected.command,
  );
  writeSettings(target, "cursor", settings);
}

function editedTimeout(target, root) {
  exact(target, root);
  const { settings, managed } = cursorStopRegistration(target, root);
  managed.timeout = 99;
  writeSettings(target, "cursor", settings);
}

const scenarios = {
  empty,
  mergeable,
  removeCursor,
  editedTimeout,
};
const [operation, ...args] = process.argv.slice(2);
scenarios[operation](...args);
