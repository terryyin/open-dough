// @ts-check
import { statSync } from "node:fs";
import { join } from "node:path";
import { readInstalledRecord } from "./open-dough-release-records.mjs";
import { firstBaselineMismatch } from "./open-dough-payload-comparison.mjs";

/** @typedef {import("./open-dough-installation.mjs").NativeRoot} NativeRoot */
/** @typedef {{roots: readonly NativeRoot[], source: string, latest: string, previous: string, force?: boolean}} RecordRequest */
/** @typedef {{native: NativeRoot, installed: string}} RecordedRoot */
/** @typedef {{outcome: "refused", message: string, status: 1}} UpdateRefusal */
/** @typedef {{outcome: "baselines-needed", roots: RecordedRoot[], baselines: string[]}} BaselinesNeeded */
/** Explicit force replaces every root without reading its records or baselines.
 * @typedef {{outcome: "forced"}} ForcedReplacement */
/** @typedef {UpdateRefusal | BaselinesNeeded | ForcedReplacement} RecordDecision */
/** @typedef {import("./open-dough-payload-comparison.mjs").BaselineEntry} BaselineEntry */
/** @typedef {import("./open-dough-payload-comparison.mjs").Baseline} Baseline */
/** @typedef {{native: NativeRoot, recorded: {installed: string, baseline: Baseline} | null}} BaselineRoot */
/** @typedef {{roots: readonly BaselineRoot[], latest: string}} BaselineRequest */
/** @typedef {UpdateRefusal | {outcome: "current"} | {outcome: "update"}} BaselineDecision */

/** @param {string} digits */
function numeric(digits) {
  return BigInt(digits || "0");
}

/** @param {string} first @param {string} second @returns {"older" | "equal" | "newer"} */
function compareVersions(first, second) {
  if (first === second) return "equal";
  const a = first.split(".");
  const b = second.split(".");
  for (let index = 0; index < 3; index += 1) {
    const left = numeric(a[index] ?? "");
    const right = numeric(b[index] ?? "");
    if (left !== right) return left < right ? "older" : "newer";
  }
  return "equal";
}

/** @param {string} message @returns {UpdateRefusal} */
function refuse(message) {
  return { outcome: "refused", message, status: 1 };
}

/** @param {NativeRoot} native @param {RecordRequest} request @returns {UpdateRefusal | RecordedRoot} */
function readRecordedRoot(native, { source, latest, previous }) {
  const { platform, destination } = native;
  // The source record's own read diagnostics are not part of this refusal.
  const recordedSource = readInstalledRecord(
    "SOURCE",
    join(destination, "SOURCE"),
  );
  if (recordedSource.outcome !== "read" || recordedSource.value !== source)
    return refuse(
      `${platform}: SOURCE conflicts with the shared installation; ordinary update refuses without writes.`,
    );
  const malformed = `${platform}: missing or malformed VERSION; ordinary all-tool update refuses without writes.`;
  const versionPath = join(destination, "VERSION");
  /** @type {string[]} */
  const diagnostics = [];
  const version = readInstalledRecord("VERSION", versionPath, diagnostics);
  if (version.outcome === "missing")
    return refuse(
      `Missing installed version record: ${versionPath}\n${malformed}`,
    );
  if (version.outcome !== "read")
    return refuse(
      `${diagnostics.join("")}Malformed installed record: ${versionPath}\n${malformed}`,
    );
  const installed = version.value;
  if (compareVersions(installed, latest) === "newer")
    return refuse(
      `${platform}: installed ${installed} is newer than source ${latest}; ordinary all-tool update refuses without a downgrade.`,
    );
  if (compareVersions(installed, previous || latest) === "older")
    return refuse(
      `${platform}: installed ${installed} is older than the supported update baseline (previous ${previous || "none"}, latest ${latest}). Use --force to explicitly reinstall latest.`,
    );
  return { native, installed };
}

/** Read every present root's records before any baseline is fetched, unless
 * explicit force skips the records, the window and the baselines.
 * @param {RecordRequest} request @returns {RecordDecision}
 */
export function decideFromRecords(request) {
  if (request.force) return { outcome: "forced" };
  /** @type {RecordedRoot[]} */
  const roots = [];
  for (const native of request.roots) {
    try {
      if (!statSync(native.destination).isDirectory()) continue;
    } catch {
      continue;
    }
    const recorded = readRecordedRoot(native, request);
    if ("outcome" in recorded) return recorded;
    roots.push(recorded);
  }
  const baselines = [...new Set(roots.map(({ installed }) => installed))];
  return { outcome: "baselines-needed", roots, baselines };
}

/** Verify every recorded root against its fetched baseline, in root order.
 * @param {BaselineRequest} request @returns {BaselineDecision}
 */
export function decideFromBaselines({ roots, latest }) {
  let current = true;
  for (const { native, recorded } of roots) {
    if (recorded === null) {
      current = false;
      continue;
    }
    const mismatch = firstBaselineMismatch(native.root, recorded.baseline);
    if (mismatch !== null)
      return refuse(
        `Managed payload mismatch: ${native.root} ${mismatch}\nInstalled files do not match recorded release ${recorded.installed}; ordinary update requires an unchanged installation.`,
      );
    if (compareVersions(recorded.installed, latest) !== "equal")
      current = false;
  }
  return current ? { outcome: "current" } : { outcome: "update" };
}
