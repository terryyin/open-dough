// @ts-check
// Read the installed certificate records, not a release tree's VERSION file.
import { statSync } from "node:fs";
import { readRecordText } from "./open-dough-installation.mjs";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";

/** @typedef {"VERSION" | "SOURCE"} RecordKind */
/** @typedef {{outcome: "read", value: string} | {outcome: "missing" | "malformed", path: string, message: string}} RecordResult */

/**
 * The record is its first line. Empty trailing lines are allowed, but no
 * trailing data, including a last line without a newline.
 * @param {RecordKind} kind
 * @param {string} path
 * @param {string[]} [diagnostics]
 * @returns {RecordResult}
 */
export function readInstalledRecord(kind, path, diagnostics = []) {
  const name =
    kind === "VERSION" ? "installed record" : "installed source record";
  /** @type {RecordResult} */
  const malformed = {
    outcome: "malformed",
    path,
    message: `Malformed ${name}: ${path}`,
  };
  let stats;
  try {
    stats = statSync(path);
  } catch {
    return {
      outcome: "missing",
      path,
      message: `Missing installed ${kind === "VERSION" ? "version" : "source"} record: ${path}`,
    };
  }
  if (!stats.isFile()) return malformed;
  const text = readRecordText(path, diagnostics);
  if (text === null) return malformed;
  const [value, ...remainder] = text.split("\n");
  if (
    !value ||
    remainder.some((line) => line !== "") ||
    (kind === "VERSION" && !/^[0-9]+\.[0-9]+\.[0-9]+$/.test(value))
  )
    return malformed;
  return { outcome: "read", value };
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
