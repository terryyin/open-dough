// @ts-check
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** @typedef {import("./open-dough-installation.mjs").NativeRoot} NativeRoot */
/** @typedef {{roots: readonly NativeRoot[], source: string, latest: string, previous: string}} RecordRequest */
/** @typedef {{native: NativeRoot, installed: string}} RecordedRoot */
/** @typedef {{outcome: "refused", message: string, status: 1}} UpdateRefusal */
/** @typedef {{outcome: "baselines-needed", roots: RecordedRoot[], baselines: string[]}} BaselinesNeeded */
/** @typedef {UpdateRefusal | BaselinesNeeded} RecordDecision */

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
 * @param {string} path @returns {{state: "missing"} | {state: "malformed"} | {state: "read", value: string}}
 */
function readOneLine(path) {
  let stats;
  try {
    stats = statSync(path);
  } catch {
    return { state: "missing" };
  }
  if (!stats.isFile()) return { state: "malformed" };
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return { state: "malformed" };
  }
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
  const recordedSource = readOneLine(join(destination, "SOURCE"));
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
  const version = readOneLine(versionPath);
  if (version.state === "missing")
    return refuse(
      `Missing installed version record: ${versionPath}\n${malformed}`,
    );
  if (version.state === "malformed" || !isReleaseVersion(version.value))
    return refuse(`Malformed installed record: ${versionPath}\n${malformed}`);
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

/** Read every present root's records before any baseline is fetched.
 * @param {RecordRequest} request @returns {RecordDecision}
 */
export function decideFromRecords(request) {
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
