// @ts-check
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { planInstallation } from "./open-dough-installation.mjs";
import { copyThenMatchPayload } from "./open-dough-payload-bytes.mjs";
import { certifyRecords } from "./open-dough-install-records.mjs";

/** @import {InstallAction, InstallRequest, NativeRoot, InstallRefusal} from "./open-dough-installation.mjs" */
/** @typedef {{outcome: "completed", native: NativeRoot, action: InstallAction, diagnostics: string[]} | {outcome: "failed", native: NativeRoot, action: InstallAction, diagnostics: string[], status: 1 | 2, message: string}} RootResult */

/** @param {string} platform @param {string} reason */
function incomplete(platform, reason) {
  return `${platform}: ${reason} Installed files may be incomplete. The last successful record was left unchanged. Recover with an explicit --force reinstall.`;
}

/** @param {InstallRequest} request @param {NativeRoot} native @param {InstallAction} action @param {string | undefined} trace @returns {RootResult} */
function installRoot(request, native, action, trace) {
  /** @type {string[]} */
  const diagnostics = [];
  const result = { native, action, diagnostics };
  if (action === "skip") return { ...result, outcome: "completed" };
  try {
    if (trace) appendFileSync(trace, `install ${native.destination}\n`);
    const directories = new Set(
      request.managedFiles.map((file) => dirname(join(native.root, file))),
    );
    for (const directory of directories)
      mkdirSync(directory, { recursive: true });
  } catch (error) {
    return {
      ...result,
      outcome: "failed",
      status: 1,
      message: error instanceof Error ? error.message : String(error),
    };
  }
  const copied = copyThenMatchPayload(
    request.skills,
    native.root,
    request.managedFiles,
  );
  if (copied.outcome === "unreadable")
    return { ...result, outcome: "failed", status: 2, message: copied.message };
  if (copied.outcome !== "matched") {
    if (copied.outcome === "write-failed")
      diagnostics.push(`${copied.message}\n`);
    const reason =
      copied.outcome === "different"
        ? "Installed payload verification failed."
        : "Copy failed after replacement started.";
    return {
      ...result,
      outcome: "failed",
      status: 1,
      message: incomplete(native.platform, reason),
    };
  }
  try {
    certifyRecords(
      native.destination,
      request.recordedSource,
      request.version,
      diagnostics,
    );
  } catch (error) {
    diagnostics.push(
      `${error instanceof Error ? error.message : String(error)}\n`,
    );
    return {
      ...result,
      outcome: "failed",
      status: 1,
      message: incomplete(
        native.platform,
        "Failed to write installation records after replacement started.",
      ),
    };
  }
  return { ...result, outcome: "completed" };
}

/** @typedef {(InstallRefusal & {diagnostics?: string[]}) | {outcome: "installation", roots: RootResult[], diagnostics?: string[]}} InstallResult */

/** Preflight the entire request before the first replacement.
 * @param {InstallRequest} request @param {string} [trace]
 * @returns {InstallResult}
 */
export function installPayload(request, trace) {
  const plan = planInstallation(request);
  if (plan.outcome === "refused") return plan;
  /** @type {RootResult[]} */
  const roots = [];
  for (const [index, native] of request.roots.entries()) {
    const action = plan.actions[index];
    if (!action) throw new Error("Missing installation action.");
    const result = installRoot(request, native, action, trace);
    roots.push(result);
    if (result.outcome === "failed") break;
  }
  return {
    outcome: "installation",
    roots,
    ...(plan.diagnostics && { diagnostics: plan.diagnostics }),
  };
}
