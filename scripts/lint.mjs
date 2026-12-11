import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

import {
  collectAuthoredFindings,
  eslintCouldNotCheck,
  eslintOptions,
  runEslintFiles,
} from "./lint-eslint.mjs";
import { selectLintFiles } from "./lint-file-selection.mjs";
import { reportError, run } from "./lint-tool-process.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
process.chdir(root);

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

const selection = await selectLintFiles(
  root,
  staged ? "staged" : changed ? "changed" : "all",
);
if (!selection) process.exit(1);
const { scriptFiles, eslintFiles, prettierFiles, shellFiles } = selection;

const shfmtOptions = ["-i", "2", "-ci", "-bn", "-sr"];

if (fix) {
  console.log("Applying automatic fixes...");
  // Remaining diagnostics are checked again below after every tool has had a
  // chance to fix files.
  if (eslintCouldNotCheck(runEslintFiles(eslintFiles, ["--fix"]))) {
    failed = true;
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

function checkAuthored() {
  const {
    fixable,
    refused,
    failed: lintFailed,
  } = collectAuthoredFindings(eslintFiles);
  if (lintFailed) failed = true;
  const describe = ({ filePath, line, column, message, ruleId }) =>
    `  ${filePath}:${line ?? 0}:${column ?? 0}  ${message}  ${ruleId ?? ""}`;
  if (fixable.length > 0) {
    console.log("npm run format will fix:");
    for (const finding of fixable) console.log(describe(finding));
  }
  if (refused.length > 0) {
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
