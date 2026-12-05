// @ts-check
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { isRegularFile, readRecordText } from "./open-dough-installation.mjs";
import { matchPayload } from "./open-dough-payload-bytes.mjs";

/** @typedef {import("./open-dough-installation.mjs").NativeRoot} NativeRoot */
/** @typedef {{roots: readonly NativeRoot[], source: string, latest: string, previous: string, force?: boolean}} RecordRequest */
/** @typedef {{native: NativeRoot, installed: string}} RecordedRoot */
/** @typedef {{outcome: "refused", message: string, status: 1}} UpdateRefusal */
/** @typedef {{outcome: "baselines-needed", roots: RecordedRoot[], baselines: string[]}} BaselinesNeeded */
/** Explicit force replaces every root without reading its records or baselines.
 * @typedef {{outcome: "forced"}} ForcedReplacement */
/** @typedef {UpdateRefusal | BaselinesNeeded | ForcedReplacement} RecordDecision */
/** A managed path the baseline delivered (bytes must match) or one it did not (must be absent).
 * @typedef {{path: string, delivered: boolean}} BaselineEntry */
/** @typedef {{skills: string, entries: readonly BaselineEntry[]}} Baseline */
/** @typedef {{native: NativeRoot, recorded: {installed: string, baseline: Baseline} | null}} BaselineRoot */
/** @typedef {{roots: readonly BaselineRoot[], latest: string}} BaselineRequest */
/** @typedef {UpdateRefusal | {outcome: "current"} | {outcome: "update"}} BaselineDecision */

/** @param {string} version */
function isReleaseVersion(version) {
  return /^[0-9]+\.[0-9]+\.[0-9]+$/.test(version);
}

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

/** A one-line record: the first line and nothing but blank trailing lines.
 * @param {string} path @param {string[]} diagnostics
 * @returns {{state: "missing"} | {state: "malformed"} | {state: "read", value: string}}
 */
function readOneLine(path, diagnostics) {
  let stats;
  try {
    stats = statSync(path);
  } catch {
    return { state: "missing" };
  }
  if (!stats.isFile()) return { state: "malformed" };
  const text = readRecordText(path, diagnostics);
  if (text === null) return { state: "malformed" };
  const newline = text.indexOf("\n");
  const value = newline === -1 ? text : text.slice(0, newline);
  const rest = newline === -1 ? "" : text.slice(newline + 1);
  return /^\n*$/.test(rest) ? { state: "read", value } : { state: "malformed" };
}

/** @param {string} message @returns {UpdateRefusal} */
function refuse(message) {
  return { outcome: "refused", message, status: 1 };
}

/** @param {NativeRoot} native @param {RecordRequest} request @returns {UpdateRefusal | RecordedRoot} */
function readRecordedRoot(native, { source, latest, previous }) {
  const { platform, destination } = native;
  // The source record's own read diagnostics are not part of this refusal.
  const recordedSource = readOneLine(join(destination, "SOURCE"), []);
  if (
    recordedSource.state !== "read" ||
    recordedSource.value === "" ||
    recordedSource.value !== source
  )
    return refuse(
      `${platform}: SOURCE conflicts with the shared installation; ordinary update refuses without writes.`,
    );
  const malformed = `${platform}: missing or malformed VERSION; ordinary all-tool update refuses without writes.`;
  const versionPath = join(destination, "VERSION");
  /** @type {string[]} */
  const diagnostics = [];
  const version = readOneLine(versionPath, diagnostics);
  if (version.state === "missing")
    return refuse(
      `Missing installed version record: ${versionPath}\n${malformed}`,
    );
  if (version.state === "malformed" || !isReleaseVersion(version.value))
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

/** The first managed path that keeps a root from matching its baseline, in
 * declaration order: a differing delivered file before any absence failure.
 * @param {string} root @param {Baseline} baseline @returns {string | null}
 */
function firstMismatch(root, { skills, entries }) {
  /** @type {string[]} */
  const delivered = [];
  let structural = null;
  for (const { path, delivered: wasDelivered } of entries) {
    if (!wasDelivered) {
      if (existsSync(join(root, path))) {
        structural = path;
        break;
      }
      continue;
    }
    if (
      !isRegularFile(join(skills, path)) ||
      !isRegularFile(join(root, path))
    ) {
      structural = path;
      break;
    }
    delivered.push(path);
  }
  if (structural === null && delivered.length > 0) {
    if (matchPayload(skills, root, delivered).outcome === "matched")
      return null;
  }
  const differing = delivered.find(
    (path) => matchPayload(skills, root, [path]).outcome !== "matched",
  );
  return differing ?? structural;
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
    const mismatch = firstMismatch(native.root, recorded.baseline);
    if (mismatch !== null)
      return refuse(
        `Managed payload mismatch: ${native.root} ${mismatch}\nInstalled files do not match recorded release ${recorded.installed}; ordinary update requires an unchanged installation.`,
      );
    if (compareVersions(recorded.installed, latest) !== "equal")
      current = false;
  }
  return current ? { outcome: "current" } : { outcome: "update" };
}
