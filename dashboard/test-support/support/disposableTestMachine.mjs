// The developer's machine of its own that every dashboard and E2E runner gives
// its run.
import { mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

// What marks a process as running on a cloud host. The start commands
// (Distribution/src/skills/dough-execute-plan/scripts/hosted-start.mjs) read
// them and refuse an ordinary start there.
export const cloudHostSignals = [
  "CLAUDE_CODE_REMOTE",
  "CODEX_CAAS_SESSION_ID",
  "CODEX_ENVIRONMENT_ID",
];

/**
 * Gives this process, its workers and their descendants a developer's machine
 * of their own, whatever ran the command: a disposable home, and no cloud
 * host signal, as in the shell runner (scripts/test-environment.bash). A spec
 * of hosted work sets its own signal.
 */
export function useDisposableTestMachine() {
  for (const name of cloudHostSignals) delete process.env[name];
  useDisposableTestHome();
}

function useDisposableTestHome() {
  // Browser runners still need the browser registry from the original home.
  const browserPath =
    process.env["PLAYWRIGHT_BROWSERS_PATH"] ??
    process.env["npm_config_playwright_browsers_path"] ??
    process.env["npm_package_config_playwright_browsers_path"];
  if (!browserPath) {
    const home = homedir();
    const cache =
      process.platform === "darwin"
        ? path.join(home, "Library", "Caches")
        : process.platform === "win32"
          ? process.env["LOCALAPPDATA"] || path.join(home, "AppData", "Local")
          : process.env["XDG_CACHE_HOME"] || path.join(home, ".cache");
    process.env["PLAYWRIGHT_BROWSERS_PATH"] = path.join(cache, "ms-playwright");
  }

  const home = mkdtempSync(path.join(tmpdir(), "dough-dashboard-test-home-"));
  process.env["HOME"] = home;
  if (process.platform === "win32") process.env["USERPROFILE"] = home;
  process.once("exit", () => rmSync(home, { recursive: true, force: true }));
}
