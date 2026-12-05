#!/usr/bin/env node
// Compare or copy managed payload files in listed order.
import { chmodSync, copyFileSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isDirectEntry } from "./open-dough-cli-entry.mjs";

/** @typedef {{ outcome: "matched" } | { outcome: "different" } | { outcome: "unreadable", message: string }} MatchResult */
/** @typedef {MatchResult | { outcome: "write-failed", message: string }} CopyResult */

/** @param {unknown} error */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/** @template T @param {() => T} read */
function readIfPresent(read) {
  try {
    return read();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

/**
 * @param {string} sourceRoot
 * @param {string} destRoot
 * @param {readonly string[]} files
 * @returns {MatchResult}
 */
export function matchPayload(sourceRoot, destRoot, files) {
  try {
    for (const relative of files) {
      const source = readIfPresent(() =>
        readFileSync(join(sourceRoot, relative)),
      );
      const dest = readIfPresent(() => readFileSync(join(destRoot, relative)));
      if (source === null || dest === null || !source.equals(dest)) {
        return { outcome: "different" };
      }
    }
  } catch (error) {
    return { outcome: "unreadable", message: messageOf(error) };
  }
  return { outcome: "matched" };
}

/**
 * Replace each file, keeping its existing mode, then verify the written bytes.
 * @param {string} sourceRoot
 * @param {string} destRoot
 * @param {readonly string[]} files
 * @returns {CopyResult}
 */
export function copyThenMatchPayload(sourceRoot, destRoot, files) {
  try {
    for (const relative of files) {
      const destPath = join(destRoot, relative);
      const previous = readIfPresent(() => statSync(destPath));
      copyFileSync(join(sourceRoot, relative), destPath);
      if (previous) chmodSync(destPath, previous.mode & 0o777);
    }
  } catch (error) {
    return { outcome: "write-failed", message: messageOf(error) };
  }
  return matchPayload(sourceRoot, destRoot, files);
}

function run() {
  const [mode, sourceRoot, destRoot] = process.argv.slice(2);
  if (
    (mode !== "match" && mode !== "copy-then-match") ||
    !sourceRoot ||
    !destRoot ||
    process.argv.length !== 5
  ) {
    console.error(
      "Usage: open-dough-payload-bytes.mjs <match|copy-then-match> <source-skills> <dest-root>",
    );
    return 2;
  }

  const files = readFileSync(0, "utf8").split("\n").filter(Boolean);
  const result =
    mode === "match"
      ? matchPayload(sourceRoot, destRoot, files)
      : copyThenMatchPayload(sourceRoot, destRoot, files);
  if ("message" in result) console.error(result.message);
  switch (result.outcome) {
    case "matched":
      return 0;
    case "different":
      return mode === "match" ? 1 : 3;
    case "unreadable":
      return mode === "match" ? 2 : 4;
    case "write-failed":
      return 1;
  }
}

if (isDirectEntry(import.meta.url)) {
  process.exitCode = run();
}
