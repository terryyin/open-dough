// @ts-check
// Classify and remove known dropped delivery paths, independently of acquisition.
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, rmdirSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";
import { isGitObjectId } from "./open-dough-release-history.mjs";

/** @typedef {import("./open-dough-release-history.mjs").DeliveryFact} DeliveryFact */
/** @typedef {{path: string, status: "unedited" | "edited"}} Leftover */
/** @typedef {"unedited" | "all"} RemovalSelection */

/** @param {string} path */
function requireRelativePath(path) {
  if (
    /[\t\r\n\0]/.test(path) ||
    path.split("/").some((part) => !part || part === "." || part === "..")
  )
    throw new Error("Invalid leftover delivery path");
}

/** @param {unknown} error @param {string[]} codes */
function hasCode(error, codes) {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    codes.includes(error.code)
  );
}

/** @param {string} path */
function fileState(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (!hasCode(error, ["ENOENT", "ENOTDIR"])) throw error;
  }
}

/**
 * Classify only files at formerly delivered paths absent from incoming
 * delivery. Git hashes the installed bytes in the acquired repository's
 * object format; any delivering blob is sufficient evidence.
 * @param {string} history
 * @param {readonly string[]} incoming
 * @param {readonly DeliveryFact[]} delivered
 * @param {string} root
 * @returns {Leftover[]}
 */
export function classifyLeftovers(history, incoming, delivered, root) {
  const current = new Set(incoming);
  /** @type {Map<string, Set<string>>} */
  const dropped = new Map();
  for (const { path, blob } of delivered) {
    requireRelativePath(path);
    if (!isGitObjectId(blob)) throw new Error("Invalid leftover delivery blob");
    if (current.has(path)) continue;
    if (!dropped.has(path)) dropped.set(path, new Set());
    dropped.get(path)?.add(blob);
  }
  /** @type {Leftover[]} */
  const leftovers = [];
  for (const [path, blobs] of dropped) {
    const installed = join(root, path);
    if (!fileState(installed)?.isFile()) continue;
    const blob = execFileSync(
      "git",
      ["-C", history, "hash-object", "--", installed],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      },
    ).trim();
    leftovers.push({ path, status: blobs.has(blob) ? "unedited" : "edited" });
  }
  return leftovers;
}

/** @param {string} root @param {string} path */
function pruneEmptyDirectories(root, path) {
  let directory = dirname(path);
  while (directory !== ".") {
    try {
      rmdirSync(join(root, directory));
    } catch (error) {
      if (hasCode(error, ["ENOTEMPTY", "EEXIST"])) break;
      throw error;
    }
    directory = dirname(directory);
  }
}

/**
 * Apply the classified removal selection after successful installation.
 * Return only paths actually removed, and prune only the directories those
 * removals empty. A failed removal is not reported as success.
 * @param {string} root
 * @param {readonly Leftover[]} leftovers
 * @param {RemovalSelection} selection
 * @returns {string[]}
 */
export function removeLeftovers(root, leftovers, selection) {
  if (selection !== "all" && selection !== "unedited")
    throw new Error("Invalid leftover removal selection");
  for (const { path, status } of leftovers) {
    requireRelativePath(path);
    if (status !== "unedited" && status !== "edited")
      throw new Error("Invalid leftover status");
  }
  /** @type {string[]} */
  const removed = [];
  for (const { path, status } of leftovers) {
    if (status !== "unedited" && selection !== "all") continue;
    const installed = join(root, path);
    const state = fileState(installed);
    if (!state) continue;
    if (!state.isFile())
      throw new Error(`Not a regular leftover file: ${installed}`);
    unlinkSync(installed);
    removed.push(path);
    pruneEmptyDirectories(root, path);
  }
  return removed;
}

/** @param {string} file */
function lines(file) {
  const rows = readFileSync(file, "utf8").split("\n");
  if (rows.at(-1) === "") rows.pop();
  return rows;
}

/** @param {string} file @returns {DeliveryFact[]} */
function readDeliveryFacts(file) {
  return lines(file).map((row) => {
    const [path, blob, extra] = row.split("\t");
    if (!blob || extra !== undefined)
      throw new Error("Invalid leftover delivery record");
    return { path, blob };
  });
}

/** @param {string} file @returns {Leftover[]} */
function readLeftovers(file) {
  return lines(file).map((row) => {
    const [status, path, extra] = row.split("\t");
    if (
      (status !== "unedited" && status !== "edited") ||
      !path ||
      extra !== undefined
    )
      throw new Error("Invalid leftover classification record");
    return { status, path };
  });
}

function main() {
  const [, , operation, root, first, second, third] = process.argv;
  if (operation === "classify") {
    const leftovers = classifyLeftovers(
      first,
      lines(second),
      readDeliveryFacts(third),
      root,
    );
    for (const { path, status } of leftovers)
      process.stdout.write(`${status}\t${path}\n`);
  } else if (
    operation === "remove" &&
    (second === "unedited" || second === "all")
  ) {
    for (const path of removeLeftovers(root, readLeftovers(first), second))
      process.stdout.write(`${path}\n`);
  } else {
    throw new Error("Invalid leftover operation");
  }
}

if (isDirectEntry(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(
      `Cannot process release leftovers: ${error instanceof Error ? error.message : error}`,
    );
    process.exitCode = 1;
  }
}
