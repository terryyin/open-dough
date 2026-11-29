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
// --authored reports, before focused tests, the ESLint findings that the
// formatter's own file selection would leave after its automatic fixes.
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

// ESLint skips listed files under its own ignores (.planning/) silently, and
// Prettier keeps honoring .prettierignore for explicit paths. Selective runs
// drop such files up front so a tool is needed only when a file remains for it.
const scriptFiles = files.filter((file) =>
  /\.(?:js|cjs|mjs|jsx|ts|mts|tsx)$/.test(file),
);
const jsonFiles = files.filter((file) => /\.jsonc?$/.test(file));
let eslintFiles = scriptFiles;
let prettierFiles = [...scriptFiles, ...jsonFiles];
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
const shfmtOptions = ["-i", "2", "-ci", "-bn", "-sr"];
const shellFiles = files.filter(
  (file) =>
    /\.(?:sh|bash|ksh|bats)$/.test(file) ||
    // Also lint extensionless scripts identified by their interpreter.
    /^#![^\r\n]*\b(?:sh|bash|dash|ksh)\b/.test(readFileSync(file, "utf8")),
);

if (fix) {
  console.log("Applying automatic fixes...");
  // ESLint may return 1 for remaining diagnostics. Check them again below
  // after every tool has had a chance to fix files.
  if (eslintFiles.length > 0) {
    const eslint = run("eslint", [
      "--fix",
      ...eslintOptions,
      "--",
      ...eslintFiles,
    ]);
    if (eslint.status !== 0 && eslint.status !== 1) {
      failed = true;
    }
  }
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

if (authored) {
  console.log("Checking authored files for findings formatting leaves...");
  checkFiles("eslint", ["--fix-dry-run", ...eslintOptions], eslintFiles);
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
        ? "Lint failed: npm run format cannot fix these findings."
        : "Lint failed. Run npm run format to apply automatic fixes.",
  );
}
process.exitCode = failed ? 1 : 0;
