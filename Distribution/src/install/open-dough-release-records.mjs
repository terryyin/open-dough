// @ts-check
// Read the installed certificate records, not a release tree's VERSION file.
import { existsSync, readFileSync, statSync } from "node:fs";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";

/** @typedef {"VERSION" | "SOURCE"} RecordKind */
/** @typedef {{outcome: "read", value: string} | {outcome: "missing" | "malformed", path: string, message: string}} RecordResult */

/**
 * The record is its first line. Empty trailing lines are allowed, but no
 * trailing data, including a last line without a newline.
 * @param {RecordKind} kind
 * @param {string} path
 * @returns {RecordResult}
 */
export function readInstalledRecord(kind, path) {
  const name =
    kind === "VERSION" ? "installed record" : "installed source record";
  /** @type {RecordResult} */
  const malformed = {
    outcome: "malformed",
    path,
    message: `Malformed ${name}: ${path}`,
  };
  try {
    if (!existsSync(path))
      return {
        outcome: "missing",
        path,
        message: `Missing installed ${kind === "VERSION" ? "version" : "source"} record: ${path}`,
      };
    if (!statSync(path).isFile()) return malformed;
    const [value, ...remainder] = readFileSync(path, "utf8").split("\n");
    if (
      !value ||
      remainder.some((line) => line !== "") ||
      (kind === "VERSION" && !/^[0-9]+\.[0-9]+\.[0-9]+$/.test(value))
    )
      return malformed;
    return { outcome: "read", value };
  } catch {
    return malformed;
  }
}

function main() {
  const [, , kind, path] = process.argv;
  if (kind !== "VERSION" && kind !== "SOURCE")
    throw new Error("Unknown installed record kind.");
  const result = readInstalledRecord(kind, path);
  if (result.outcome === "read") {
    console.log(result.value);
    return;
  }
  if (kind === "VERSION" && result.outcome === "missing") return;
  console.error(result.message);
  process.exitCode = result.outcome === "missing" ? 1 : 2;
}

if (isDirectEntry(import.meta.url)) main();
