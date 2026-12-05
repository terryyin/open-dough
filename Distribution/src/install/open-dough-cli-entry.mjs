// @ts-check
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Node normally canonicalizes the entry URL, including macOS's /tmp alias.
// Imported operations must remain inert; a directly invoked CLI may use an alias.
/** @param {string} moduleUrl */
export function isDirectEntry(moduleUrl) {
  const entry = process.argv[1];
  if (!entry) return false;
  if (moduleUrl === pathToFileURL(entry).href) return true;
  try {
    return moduleUrl === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}
