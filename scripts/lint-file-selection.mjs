import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { run } from "./lint-tool-process.mjs";

// NUL-separated listings preserve spaces. Formatting selects changes against
// HEAD plus new non-ignored files unless --all requests the full tree. Include
// the index separately: a staged edit can have a working copy equal to HEAD.
// --staged still checks only staged paths, using their working-tree copies.
function listingQueries(mode) {
  switch (mode) {
    case "staged":
      return [["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]];
    case "changed":
      return [
        ["diff", "HEAD", "--name-only", "--diff-filter=d", "-z"],
        ["diff", "--cached", "--name-only", "--diff-filter=d", "-z"],
        ["ls-files", "--others", "--exclude-standard", "-z"],
      ];
    default:
      return [["ls-files", "--cached", "--others", "--exclude-standard", "-z"]];
  }
}

function gitPaths(root, args) {
  const listing = run("git", args, {
    cwd: root,
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (listing.status !== 0) return undefined;
  return listing.stdout.split("\0");
}

function listedFiles(root, mode) {
  const paths = [];
  for (const args of listingQueries(mode)) {
    const listed = gitPaths(root, args);
    if (!listed) return undefined;
    paths.push(...listed);
  }
  return [...new Set(paths)].filter((file) => {
    const path = join(root, file);
    return file && existsSync(path) && statSync(path).isFile();
  });
}

// Of the listed paths, those Git matches against an ignore list. Git reads the
// patterns, so no ignoring tool has to be installed.
function ignoredBy(root, excludeFrom, paths) {
  if (paths.length === 0) return new Set();
  const ignored = gitPaths(root, [
    "ls-files",
    "-cio",
    "-z",
    `--exclude-from=${excludeFrom}`,
    "--",
    ...paths,
  ]);
  if (ignored) return new Set(ignored);
}

async function withoutEslintIgnores(root, files) {
  // Git reads the patterns from a file; a pipe is not readable as one on Linux.
  const patterns = mkdtempSync(join(tmpdir(), "lint-eslint-ignores-"));
  try {
    const eslintIgnores = join(patterns, "ignores");
    writeFileSync(
      eslintIgnores,
      (
        await import(pathToFileURL(join(root, "eslint.ignores.mjs")).href)
      ).default.join("\n"),
    );
    const ignored = ignoredBy(root, eslintIgnores, files);
    return ignored && files.filter((file) => !ignored.has(file));
  } finally {
    rmSync(patterns, { recursive: true, force: true });
  }
}

/**
 * Select the real repository's files for lint or formatting tools.
 * @param {string} root
 * @param {"staged" | "changed" | "all"} mode
 */
export async function selectLintFiles(root, mode) {
  const files = listedFiles(root, mode);
  if (!files) return undefined;

  // Script sources, before any ignore list applies: staging one makes the
  // pre-commit hook typecheck, and --authored typechecks on the same condition.
  const scriptFiles = files.filter((file) =>
    /\.(?:js|cjs|mjs|jsx|ts|mts|tsx)$/.test(file),
  );
  const jsonFiles = files.filter((file) => /\.jsonc?$/.test(file));
  let eslintFiles = scriptFiles;
  let prettierFiles = [...scriptFiles, ...jsonFiles];
  // In selective runs, drop ignored files up front so a tool is needed only
  // when a file remains for it. In whole-tree runs the tools own ignore rules.
  if (mode !== "all") {
    eslintFiles = await withoutEslintIgnores(root, scriptFiles);
    if (!eslintFiles) return undefined;
    const ignored = ignoredBy(root, ".prettierignore", prettierFiles);
    if (!ignored) return undefined;
    prettierFiles = prettierFiles.filter((file) => !ignored.has(file));
  }
  const shellFiles = files.filter(
    (file) =>
      /\.(?:sh|bash|ksh|bats)$/.test(file) ||
      // Also lint extensionless scripts identified by their interpreter.
      /^#![^\r\n]*\b(?:sh|bash|dash|ksh)\b/.test(
        readFileSync(join(root, file), "utf8"),
      ),
  );
  return { scriptFiles, eslintFiles, prettierFiles, shellFiles };
}
