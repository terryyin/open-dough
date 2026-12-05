// @ts-check
// Compare the candidate's delivered paths to their historical delivery,
// never inferring historical management merely from source-tree presence.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";
import {
  emitInventoryIssues,
  readReleasePayload,
} from "./open-dough-payload-inventory.mjs";
import { matchPayload } from "./open-dough-payload-bytes.mjs";
import { isRegularFile } from "./open-dough-installation.mjs";

/** @typedef {{outcome: "matched"} | {outcome: "different", path: string} |
 * {outcome: "unreadable", issues: import("./open-dough-payload-inventory.mjs").InventoryIssue[]}} ComparisonResult */

/** @typedef {{path: string, delivered: boolean}} BaselineEntry */
/** @typedef {{skills: string, entries: readonly BaselineEntry[]}} Baseline */
/** @typedef {{outcome: "read", baseline: Baseline} |
 * {outcome: "unreadable", issues: import("./open-dough-payload-inventory.mjs").InventoryIssue[]}} BaselineDelivery */

/** The candidate order and historical delivered membership at the shared
 * baseline boundary. Source presence alone does not establish delivery.
 * @param {string} candidate @param {string} historical
 * @returns {BaselineDelivery}
 */
export function readBaselineDelivery(candidate, historical) {
  const current = readReleasePayload(candidate);
  if (current.outcome === "unreadable") return current;
  const past = readReleasePayload(historical);
  if (past.outcome === "unreadable") return past;
  const skills = join(historical, "Distribution/src/skills");
  const delivered = new Set(past.paths);
  const entries = current.paths.map((path) => ({
    path,
    delivered: delivered.has(path) && existsSync(join(skills, path)),
  }));
  return { outcome: "read", baseline: { skills, entries } };
}

/** Compare the same delivery facts for public compare and ordinary update.
 * @param {string} root @param {Baseline} baseline
 * @returns {string | null}
 */
export function firstBaselineMismatch(root, { skills, entries }) {
  for (const { path, delivered } of entries) {
    const installed = join(root, path);
    if (!delivered) {
      if (existsSync(installed)) return path;
      continue;
    }
    if (
      !isRegularFile(join(skills, path)) ||
      !isRegularFile(installed) ||
      matchPayload(skills, root, [path]).outcome !== "matched"
    )
      return path;
  }
  return null;
}

/** Read-only comparison from explicit release directories.
 * @param {string} candidate @param {string} historical @param {string} root
 * @returns {ComparisonResult}
 */
export function compareReleasePayload(candidate, historical, root) {
  const delivery = readBaselineDelivery(candidate, historical);
  if (delivery.outcome === "unreadable") return delivery;
  const path = firstBaselineMismatch(root, delivery.baseline);
  return path === null
    ? { outcome: "matched" }
    : { outcome: "different", path };
}

function main() {
  const [, , candidate, historical, root] = process.argv;
  if (root === undefined) {
    // The ordinary update adapter needs the same explicit delivery facts
    // before it makes the per-root decision, not another inventory.
    const delivery = readBaselineDelivery(candidate, historical);
    if (delivery.outcome === "unreadable") {
      emitInventoryIssues(delivery.issues);
      process.exitCode = 1;
      return;
    }
    const rows = delivery.baseline.entries
      .map(
        ({ path, delivered }) =>
          `${delivered ? "delivered" : "absent"}\t${path}\n`,
      )
      .join("");
    process.stdout.write(`read\0${rows}\0`);
    return;
  }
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
