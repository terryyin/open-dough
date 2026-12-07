import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));

const fix = process.argv.includes("--fix");
const staged = process.argv.includes("--staged");
// --authored reports, before focused tests, the ESLint findings on the
// formatter's own file selection, failing on those its automatic fixes leave,
// and the pre-commit hook's typechecks when that selection holds a script.
const authored = process.argv.includes("--authored");
const changed = (fix && !process.argv.includes("--all")) || authored;
if (fix && staged) {
  console.error(
    "lint: --staged only checks and cannot be combined with --fix.",
  );
  process.exit(2);
}
if (authored && (fix || staged)) {
  console.error(
    "lint: --authored only checks and cannot be combined with --fix or --staged.",
  );
  process.exit(2);
}
let failed = false;

function reportError(command, error) {
  if (error?.code === "ENOENT") {
    console.error(
      `${command}: not found on PATH. Run npm ci to install eslint and prettier; shellcheck and shfmt come from your system package manager.`,
    );
  } else if (error) {
    console.error(`${command}: ${error.message}`);
  }
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: "inherit",
    ...options,
  });
  reportError(command, result.error);
  return result;
}

function check(command, args) {
  if (run(command, args).status !== 0) {
    failed = true;
  }
}

// Run a tool on the listed files only when there are any; ESLint and Prettier
// fail when given no input.
function checkFiles(command, args, files) {
  if (files.length > 0) {
    check(command, [...args, "--", ...files]);
  }
}

// Full-tree checks read independently. Join every result; fixes and staged
// hooks retain serial order.
function readOnlyCheck(command, args, files) {
  if (files.length === 0) return Promise.resolve();
  return new Promise((resolve) => {
    const child = spawn(command, [...args, "--", ...files], {
      stdio: "inherit",
    });
    child.once("error", (error) => {
      reportError(command, error);
      failed = true;
    });
    child.once("close", (code) => {
      if (code !== 0) failed = true;
      resolve();
    });
  });
}

async function readOnlyShellCheck(files) {
  // ShellCheck may follow sources named in the same invocation, even without
  // -x. Give each file its own process so its source context stays the same.
  const pending = files.values();
  const workers = Math.min(8, availableParallelism(), files.length);
  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (const file of pending) {
        await readOnlyCheck("shellcheck", [], [file]);
      }
    }),
  );
}

// NUL-separated listings preserve spaces. Formatting selects changes against
// HEAD plus new non-ignored files unless --all requests the full tree. Include
// the index separately: a staged edit can have a working copy equal to HEAD.
// --staged still checks only staged paths, using their working-tree copies.
const listings = staged
  ? [["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]]
  : changed
    ? [
        ["diff", "HEAD", "--name-only", "--diff-filter=d", "-z"],
        ["diff", "--cached", "--name-only", "--diff-filter=d", "-z"],
        ["ls-files", "--others", "--exclude-standard", "-z"],
      ]
    : [["ls-files", "--cached", "--others", "--exclude-standard", "-z"]];
const listed = listings.flatMap((args) => {
  const listing = run("git", args, {
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (listing.status !== 0) {
    process.exit(1);
  }
  return listing.stdout.split("\0");
});
const files = [...new Set(listed)].filter(
  (file) => file && existsSync(file) && statSync(file).isFile(),
);

// Of the listed paths, those Git matches against an ignore list. Git reads the
// patterns, so no ignoring tool has to be installed.
function ignoredBy(excludeFrom, paths) {
  if (paths.length === 0) {
    return new Set();
  }
  const ignored = run(
    "git",
    ["ls-files", "-cio", "-z", `--exclude-from=${excludeFrom}`, "--", ...paths],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  if (ignored.status !== 0) {
    process.exit(1);
  }
  return new Set(ignored.stdout.split("\0"));
}

// Script sources, before any ignore list applies: staging one makes the
// pre-commit hook typecheck, and --authored typechecks on the same condition.
const scriptFiles = files.filter((file) =>
  /\.(?:js|cjs|mjs|jsx|ts|mts|tsx)$/.test(file),
);
const jsonFiles = files.filter((file) => /\.jsonc?$/.test(file));
let eslintFiles = scriptFiles;
let prettierFiles = [...scriptFiles, ...jsonFiles];
// ESLint skips listed files under its own ignores (.planning/) silently, and
// Prettier keeps honoring .prettierignore for explicit paths. Selective runs
// drop such files up front so a tool is needed only when a file remains for it.
if (staged || changed) {
  // Git reads the patterns from a file; a pipe is not readable as one on Linux.
  const patterns = mkdtempSync(join(tmpdir(), "lint-eslint-ignores-"));
  const eslintIgnores = join(patterns, "ignores");
  writeFileSync(
    eslintIgnores,
    (await import("../eslint.ignores.mjs")).default.join("\n"),
  );
  const eslintIgnored = ignoredBy(eslintIgnores, scriptFiles);
  rmSync(patterns, { recursive: true, force: true });
  const prettierIgnored = ignoredBy(".prettierignore", prettierFiles);
  eslintFiles = scriptFiles.filter((file) => !eslintIgnored.has(file));
  prettierFiles = prettierFiles.filter((file) => !prettierIgnored.has(file));
}
const eslintOptions = ["--max-warnings=0", "--no-warn-ignored"];
// ESLint exits 1 for remaining findings; any other status means it could not
// lint the selection. Returns the run only when ESLint linted the files.
function lintEslintFiles(args, options) {
  if (eslintFiles.length === 0) return undefined;
  const eslint = run(
    "eslint",
    [...args, ...eslintOptions, "--", ...eslintFiles],
    options,
  );
  if (eslint.status === 0 || eslint.status === 1) return eslint;
  failed = true;
  return undefined;
}
const shfmtOptions = ["-i", "2", "-ci", "-bn", "-sr"];
const shellFiles = files.filter(
  (file) =>
    /\.(?:sh|bash|ksh|bats)$/.test(file) ||
    // Also lint extensionless scripts identified by their interpreter.
    /^#![^\r\n]*\b(?:sh|bash|dash|ksh)\b/.test(readFileSync(file, "utf8")),
);

if (fix) {
  console.log("Applying automatic fixes...");
  // Remaining diagnostics are checked again below after every tool has had a
  // chance to fix files.
  lintEslintFiles(["--fix"]);
  checkFiles("prettier", ["--write"], prettierFiles);
  for (const file of shellFiles) {
    const patch = run("shellcheck", ["--format=diff", "--", file], {
      stdio: ["ignore", "pipe", "inherit"],
    });
    if (patch.status !== 0 && patch.status !== 1) {
      failed = true;
    }
    if (patch.stdout) {
      const applied = run("git", ["apply", "--whitespace=nowarn", "-"], {
        input: patch.stdout,
        stdio: ["pipe", "inherit", "inherit"],
      });
      if (applied.status !== 0) {
        failed = true;
      }
    }
    check("shfmt", ["-w", ...shfmtOptions, "--", file]);
  }
}

// Lint the authored files once, read-only. A fix preview re-lints the fixed
// text and can misreport types on it, so a message carrying a fix is listed
// for the formatter instead of being applied.
function checkAuthored() {
  const eslint = lintEslintFiles(["--format", "json"], {
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 64 * 1024 * 1024,
  });
  if (!eslint) return;
  const findings = JSON.parse(eslint.stdout).flatMap(({ filePath, messages }) =>
    messages.map((message) => ({ filePath, ...message })),
  );
  const describe = ({ filePath, line, column, message, ruleId }) =>
    `  ${filePath}:${line ?? 0}:${column ?? 0}  ${message}  ${ruleId ?? ""}`;
  const fixable = findings.filter((finding) => finding.fix);
  const refused = findings.filter((finding) => !finding.fix);
  if (fixable.length > 0) {
    console.log("npm run format will fix:");
    for (const finding of fixable) console.log(describe(finding));
  }
  if (refused.length > 0) {
    failed = true;
    console.error("npm run format cannot fix:");
    for (const finding of refused) console.error(describe(finding));
  }
}

if (authored) {
  console.log("Checking lint findings on authored files...");
  checkAuthored();
  if (scriptFiles.length > 0) {
    console.log("Typechecking as the pre-commit hook does...");
    check("npm", ["run", "--silent", "typecheck:dashboard"]);
    check("npm", ["run", "--silent", "typecheck:distribution"]);
  }
} else if (fix || staged) {
  console.log("Checking lint and formatting (warnings fail)...");
  checkFiles("eslint", eslintOptions, eslintFiles);
  checkFiles("prettier", ["--check"], prettierFiles);
  for (const file of shellFiles) {
    check("shellcheck", ["--", file]);
    check("shfmt", ["-d", ...shfmtOptions, "--", file]);
  }
} else {
  console.log("Checking lint and formatting (warnings fail)...");
  await Promise.all([
    readOnlyCheck("eslint", eslintOptions, eslintFiles),
    readOnlyCheck("prettier", ["--check"], prettierFiles),
    readOnlyShellCheck(shellFiles),
    readOnlyCheck("shfmt", ["-d", ...shfmtOptions], shellFiles),
  ]);
}

if (failed) {
  console.error(
    fix
      ? "Format failed: unresolved findings or tool failures remain."
      : authored
        ? "Lint failed: npm run format cannot fix these findings or type errors."
        : "Lint failed. Run npm run format to apply automatic fixes.",
  );
}
process.exitCode = failed ? 1 : 0;
