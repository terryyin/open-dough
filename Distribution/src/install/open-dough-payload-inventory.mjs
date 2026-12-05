// @ts-check
// The release's own inventory, independent of host destination or Git state.
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";
import { readManagedFilesDeclaration } from "./open-dough-payload-declaration.mjs";

/**
 * @typedef {{kind: "message", message: string} |
 * {kind: "symlink" | "entry-type" | "path-name" | "test-material", path: string}} InventoryIssue
 * @typedef {{outcome: "read", paths: string[]} |
 * {outcome: "unreadable", issues: InventoryIssue[]}} InventoryResult
 */

/** @param {string} path @param {import("node:fs").Dirent} entry
 * @returns {InventoryIssue | undefined} */
function shippedIssue(path, entry) {
  if (entry.isSymbolicLink()) return { kind: "symlink", path };
  if (!entry.isDirectory() && !entry.isFile())
    return { kind: "entry-type", path };
  if (/[^A-Za-z0-9_./-]/.test(path) || /(?:^|\/)-/.test(path))
    return { kind: "path-name", path };
  if (
    /\.(?:test|spec)\./.test(entry.name) ||
    /-fixture\./i.test(entry.name) ||
    /(?:^|\/)fixtures\//i.test(path) ||
    (entry.isDirectory() && /^fixtures$/i.test(entry.name))
  )
    return { kind: "test-material", path };
}

/** @param {string} message @returns {InventoryIssue} */
function unreadable(message) {
  return { kind: "message", message };
}

/** Walk the real shipped directory, refusing its invalid entries before
 * returning any complete path inventory. A symlink is never traversed.
 * @param {string} checkout
 * @returns {InventoryResult}
 */
export function readShippedDirectory(checkout) {
  const skills = join(checkout, "Distribution/src/skills");
  /** @type {string[]} */
  const paths = [];
  /** @type {InventoryIssue[]} */
  const issues = [];
  const unsafeRoot = `Shipped directory is missing or unsafe: ${skills}`;
  try {
    if (!lstatSync(skills).isDirectory())
      return { outcome: "unreadable", issues: [unreadable(unsafeRoot)] };
  } catch {
    return { outcome: "unreadable", issues: [unreadable(unsafeRoot)] };
  }

  /** @param {string} relative */
  function visit(relative) {
    const directory = join(skills, relative);
    try {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = relative ? `${relative}/${entry.name}` : entry.name;
        const problem = shippedIssue(path, entry);
        if (problem) issues.push(problem);
        if (entry.isDirectory()) visit(path);
        else if (!problem && entry.isFile()) paths.push(path);
      }
    } catch (error) {
      issues.push(unreadable(String(error)));
    }
  }

  visit("");
  return issues.length
    ? { outcome: "unreadable", issues }
    : { outcome: "read", paths: paths.sort() };
}

/** @param {string} installer */
export function directoryFormatInstaller(installer) {
  try {
    return readFileSync(installer, "utf8")
      .split("\n")
      .includes("open_dough_payload_format=directory");
  } catch {
    return false;
  }
}

/** A directory marker selects tree membership; any other release uses its
 * historical declaration, not paths inferred from the source tree.
 * @param {string} checkout
 * @returns {InventoryResult}
 */
export function readReleasePayload(checkout) {
  const installer = join(checkout, "install.sh");
  if (directoryFormatInstaller(installer))
    return readShippedDirectory(checkout);
  const result = readManagedFilesDeclaration(installer);
  return result.outcome === "read"
    ? result
    : { outcome: "unreadable", issues: [unreadable(result.message)] };
}

// The shell adapters render invalid path names with that Bash's own %q.
/** @param {InventoryIssue[]} issues */
export function emitInventoryIssues(issues) {
  process.stdout.write(
    `unreadable\0${issues
      .map(
        (issue) =>
          `${issue.kind}\0${issue.kind === "message" ? issue.message : issue.path}\0`,
      )
      .join("")}`,
  );
}

function main() {
  const [, , operation, arg] = process.argv;
  if (operation === "directory-format") {
    process.exitCode = directoryFormatInstaller(arg) ? 0 : 1;
    return;
  }
  const result =
    operation === "directory"
      ? readShippedDirectory(arg)
      : readReleasePayload(arg);
  if (result.outcome === "read") {
    process.stdout.write(
      `read\0${result.paths.map((path) => `${path}\n`).join("")}\0`,
    );
    return;
  }
  emitInventoryIssues(result.issues);
  process.exitCode = 1;
}

if (isDirectEntry(import.meta.url)) main();
