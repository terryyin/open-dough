// Plan every host before allowing any writes. Paths and merge conflicts are
// checked here for all registration operations.
import { existsSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { mergeDocument } from "./open-dough-register-hooks-merge.mjs";
import { refusal } from "./open-dough-register-hook-values.mjs";
import {
  HOSTS,
  loadHostFragment,
  readJsonFile,
} from "./open-dough-register-hooks-fragments.mjs";

/**
 * @typedef {import("./open-dough-register-hooks-fragments.mjs").Host} Host
 * @typedef {{targetRoot: string, sourceRoot: string}} Roots
 * @typedef {import("./open-dough-register-hook-values.mjs").Refusal} Refusal
 * @typedef {{host: Host, absolutePath: string} & ({action: "skip"} | {action: "write", nextText: string})} HostPlan
 */

/** @param {string} path */
function lstatIfPresent(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

/** @param {string} targetRoot @param {string} relativePath @returns {Refusal | null} */
function destinationRefusal(targetRoot, relativePath) {
  const parts = relativePath.split("/");
  let current = targetRoot;
  for (let index = 0; index < parts.length; index += 1) {
    current = join(current, parts[index]);
    const stat = lstatIfPresent(current);
    if (stat === null) {
      continue;
    }
    if (stat.isSymbolicLink()) {
      return refusal(
        "unsafe-hooks-destination",
        `unsafe-hooks-destination: ${relativePath} uses a symlink at ${current}.`,
      );
    }
    const isLast = index === parts.length - 1;
    if (isLast) {
      if (!stat.isFile()) {
        return refusal(
          "unsafe-hooks-destination",
          `unsafe-hooks-destination: expected a regular file at ${current}.`,
        );
      }
    } else if (!stat.isDirectory()) {
      return refusal(
        "unsafe-hooks-destination",
        `unsafe-hooks-destination: expected a directory at ${current}.`,
      );
    }
  }
  return null;
}

/** @param {string} targetRoot @param {string} sourceDir @param {Host} host @returns {HostPlan | Refusal} */
function planHost(targetRoot, sourceDir, host) {
  const absolutePath = join(targetRoot, host.relativePath);
  const unsafe = destinationRefusal(targetRoot, host.relativePath);
  if (unsafe) return unsafe;
  const fragment = loadHostFragment(sourceDir, host);
  /** @type {unknown} */
  let existingDoc = null;
  if (existsSync(absolutePath)) {
    existingDoc = readJsonFile(absolutePath);
  }
  const merged = mergeDocument(
    existingDoc,
    fragment,
    host.id,
    host.relativePath,
    host.retiredEntries,
  );
  if ("outcome" in merged) {
    return merged;
  }
  const nextDoc = merged.nextDoc;
  const nextText = `${JSON.stringify(nextDoc, null, 2)}\n`;
  if (!merged.changed) {
    return { host, absolutePath, action: "skip" };
  }
  return {
    host,
    absolutePath,
    action: "write",
    nextText,
  };
}

/** @param {Roots} roots @returns {{plans: HostPlan[]} | Refusal} */
export function planAll({ targetRoot, sourceRoot }) {
  const plans = [];
  for (const host of HOSTS) {
    try {
      const plan = planHost(targetRoot, sourceRoot, host);
      if ("outcome" in plan) {
        return plan;
      }
      plans.push(plan);
    } catch (error) {
      const code =
        error instanceof Error &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : "hooks-registration-error";
      return refusal(
        code,
        error instanceof Error ? error.message : String(error),
      );
    }
  }
  return { plans };
}

/** @param {Roots} roots @returns {{outcome: "complete"} | Refusal} */
export function preflightDestinations({ targetRoot }) {
  for (const host of HOSTS) {
    const unsafe = destinationRefusal(targetRoot, host.relativePath);
    if (unsafe) return unsafe;
  }
  return { outcome: "complete" };
}
