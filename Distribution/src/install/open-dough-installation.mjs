// @ts-check
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { unsafeDestination } from "./open-dough-destination.mjs";
import { matchPayload } from "./open-dough-payload-bytes.mjs";

/** @typedef {{platform: string, root: string, destination: string}} NativeRoot */
/** @typedef {"ordinary" | "forced" | "replace-verified"} InstallMode */
/** @typedef {{roots: readonly NativeRoot[], managedFiles: readonly string[], skills: string, version: string, recordedSource: string, mode: InstallMode}} InstallRequest */
/** @typedef {"install" | "skip" | "replace"} InstallAction */
/** @typedef {{outcome: "refused", message: string, status: 1 | 2}} InstallRefusal */
/** @typedef {({outcome: "planned", actions: InstallAction[]} | InstallRefusal) & { diagnostics?: string[] }} InstallPlan */

/** @param {string} path */
function regularRecord(path) {
  try {
    return statSync(path, { throwIfNoEntry: false })?.isFile();
  } catch {
    return false;
  }
}

/** Keep the installer's native record-reader diagnostics, including filename quoting.
 * @param {string} path @param {string} expected @param {string[]} diagnostics
 */
function recordMatches(path, expected, diagnostics) {
  let value;
  try {
    value = readFileSync(path, "utf8");
  } catch {
    // On a failed read, the original reader supplies the host's diagnostic.
    // If the file became readable in between, use its successful read instead.
    const read = spawnSync("cat", [path], {
      encoding: "utf8",
      maxBuffer: Infinity,
    });
    if (read.stderr) diagnostics.push(read.stderr);
    if (read.error) diagnostics.push(`${read.error.message}\n`);
    if (read.status !== 0) return false;
    value = read.stdout;
  }
  return value.replace(/\n+$/, "") === expected;
}

/** @param {InstallRequest} request @param {NativeRoot} native @param {string[]} diagnostics @returns {InstallAction | InstallRefusal} */
function decideRoot(request, native, diagnostics) {
  const unsafe = unsafeDestination(native, request.managedFiles);
  if (unsafe) return { outcome: "refused", status: 1, message: unsafe };
  if (request.mode === "forced") return "replace";
  const { root, destination, platform } = native;
  const sourceRecord = join(destination, "SOURCE");
  const versionRecord = join(destination, "VERSION");
  if (
    regularRecord(sourceRecord) &&
    regularRecord(versionRecord) &&
    recordMatches(sourceRecord, request.recordedSource, diagnostics) &&
    recordMatches(versionRecord, request.version, diagnostics)
  ) {
    const match = matchPayload(request.skills, root, request.managedFiles);
    if (match.outcome === "matched") return "skip";
    if (match.outcome === "unreadable")
      return { outcome: "refused", status: 2, message: match.message };
  }
  if (request.mode === "replace-verified") return "replace";
  const occupied = request.managedFiles.some((file) =>
    existsSync(join(root, file.replace(/\/.*$/, ""))),
  );
  if (!occupied) return "install";
  return {
    outcome: "refused",
    status: 1,
    message: `${platform}: existing managed installation is edited, partial, or unverifiable. Use --force to explicitly reinstall.`,
  };
}

/** Decide the complete ordered request before any writes. @param {InstallRequest} request @returns {InstallPlan} */
export function planInstallation(request) {
  /** @type {InstallAction[]} */
  const actions = [];
  /** @type {string[]} */
  const diagnostics = [];
  for (const native of request.roots) {
    const action = decideRoot(request, native, diagnostics);
    if (typeof action !== "string") {
      return diagnostics.length ? { ...action, diagnostics } : action;
    }
    actions.push(action);
  }
  return {
    outcome: "planned",
    actions,
    ...(diagnostics.length > 0 && { diagnostics }),
  };
}
