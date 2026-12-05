// @ts-check
// Compare the candidate's delivered paths to their historical delivery,
// never inferring historical management merely from source-tree presence.
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";
import {
  emitInventoryIssues,
  readReleasePayload,
} from "./open-dough-payload-inventory.mjs";
import { matchPayload } from "./open-dough-payload-bytes.mjs";

/** @typedef {{outcome: "matched"} | {outcome: "different", path: string} |
 * {outcome: "unreadable", issues: import("./open-dough-payload-inventory.mjs").InventoryIssue[]}} ComparisonResult */

/** @param {string} path */
function isRegularFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/**
 * Read-only baseline proof in candidate delivery order.
 * @param {string} candidate
 * @param {string} historical
 * @param {string} root
 * @returns {ComparisonResult}
 */
export function compareReleasePayload(candidate, historical, root) {
  const current = readReleasePayload(candidate);
  if (current.outcome === "unreadable") return current;
  const past = readReleasePayload(historical);
  if (past.outcome === "unreadable") return past;

  const skills = join(historical, "Distribution/src/skills");
  const delivered = new Set(past.paths);
  for (const path of current.paths) {
    const source = join(skills, path);
    const installed = join(root, path);
    if (!existsSync(source) || !delivered.has(path)) {
      if (existsSync(installed)) return { outcome: "different", path };
      continue;
    }
    if (
      !isRegularFile(source) ||
      !isRegularFile(installed) ||
      matchPayload(skills, root, [path]).outcome !== "matched"
    )
      return { outcome: "different", path };
  }
  return { outcome: "matched" };
}

function main() {
  const [, , candidate, historical, root] = process.argv;
  const result = compareReleasePayload(candidate, historical, root);
  switch (result.outcome) {
    case "matched":
      process.stdout.write("matched\0");
      return;
    case "different":
      process.stdout.write(`different\0${result.path}\0`);
      break;
    case "unreadable":
      emitInventoryIssues(result.issues);
      break;
  }
  process.exitCode = 1;
}

if (isDirectEntry(import.meta.url)) main();
