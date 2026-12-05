#!/usr/bin/env node
// Merge Open Dough CI host hook fragments into project settings.
// Identifies managed entries by native event and exact command from the
// authoritative fragments. Preserves unrelated handlers and matcher siblings;
// refuses named conflicts without writing when a safe merge is unavailable.
import { writeFileSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  planAll,
  preflightDestinations,
} from "./open-dough-register-hooks-plan.mjs";
import { refusal } from "./open-dough-register-hook-values.mjs";

export { preflightDestinations };

/**
 * @typedef {import("./open-dough-register-hooks-plan.mjs").Roots} Roots
 * @typedef {import("./open-dough-register-hook-values.mjs").Refusal} Refusal
 * @typedef {{outcome: "complete" | "repair"} | Refusal} RegistrationStatus
 * @typedef {{host: import("./open-dough-register-hooks-fragments.mjs").Host["id"], relativePath: string, outcome: "written" | "skipped"}} HostOutcome
 * @typedef {{outcome: "complete", hosts: HostOutcome[]} | (Refusal & {hosts: HostOutcome[]})} RegistrationResult
 */

// Complete = every host already matches; repair = missing entries are mergeable.
// All hosts must be mergeable before any registration can write.
/** @param {Roots} roots @returns {RegistrationStatus} */
export function status(roots) {
  const result = planAll(roots);
  if ("outcome" in result) return result;
  return {
    outcome: result.plans.some((plan) => plan.action === "write")
      ? "repair"
      : "complete",
  };
}

/** @param {Roots} roots @returns {RegistrationStatus} */
export function preflight(roots) {
  return status(roots);
}

/** @param {Roots} roots @returns {RegistrationResult} */
export function apply(roots) {
  /** @type {HostOutcome[]} */
  const hosts = [];
  const result = planAll(roots);
  if ("outcome" in result) return { ...result, hosts };
  for (const plan of result.plans) {
    const { id: host, relativePath } = plan.host;
    if (plan.action === "skip") {
      hosts.push({ host, relativePath, outcome: "skipped" });
      continue;
    }
    try {
      mkdirSync(dirname(plan.absolutePath), { recursive: true });
      writeFileSync(plan.absolutePath, plan.nextText, "utf8");
    } catch (error) {
      return {
        ...refusal(
          "hooks-registration-failed",
          `hooks-registration-failed: could not write ${relativePath}: ${error instanceof Error ? error.message : String(error)}`,
        ),
        hosts,
      };
    }
    hosts.push({ host, relativePath, outcome: "written" });
  }
  return { outcome: "complete", hosts };
}

/** @param {string} moduleUrl @param {string | undefined} argvPath */
function isDirectCliEntry(moduleUrl, argvPath) {
  if (!argvPath) return false;
  if (moduleUrl === pathToFileURL(argvPath).href) return true;
  // The invoking path may use a platform alias (e.g. macOS /tmp).
  try {
    return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(argvPath);
  } catch {
    return false;
  }
}

function usage() {
  console.error(
    "Usage: open-dough-register-hooks.mjs <preflight-destinations|preflight|apply|status> <target> <source-dir>",
  );
  process.exit(1);
}

/** @param {RegistrationResult} result */
function reportApply(result) {
  const written = result.hosts.filter((host) => host.outcome === "written");
  for (const host of written) {
    console.log(
      `hooks: registered Open Dough entries in ${host.relativePath}.`,
    );
  }
  if (result.outcome === "refused") {
    console.error(result.message);
    if (written.length > 0) {
      console.error(
        "Installed files may be incomplete. Hook registration did not finish.",
      );
    }
    process.exit(1);
  }
  if (written.length === 0) {
    console.log(
      "hooks: all host registrations already current; left unwritten.",
    );
  }
}

function main() {
  const command = process.argv[2];
  const targetArg = process.argv[3];
  const sourceArg = process.argv[4];
  if (!command || !targetArg || !sourceArg) {
    usage();
  }
  if (
    command !== "preflight-destinations" &&
    command !== "preflight" &&
    command !== "apply" &&
    command !== "status"
  ) {
    usage();
  }

  const roots = {
    targetRoot: resolve(targetArg),
    sourceRoot: resolve(sourceArg),
  };
  if (command === "apply") {
    reportApply(apply(roots));
    return;
  }
  const result =
    command === "preflight-destinations"
      ? preflightDestinations(roots)
      : command === "preflight"
        ? preflight(roots)
        : status(roots);
  if (result.outcome === "refused") {
    console.error(result.message);
    process.exit(1);
  }
  if (command === "status") console.log(result.outcome);
}

if (isDirectCliEntry(import.meta.url, process.argv[1])) main();
