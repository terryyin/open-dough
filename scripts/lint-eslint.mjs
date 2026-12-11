import { run } from "./lint-tool-process.mjs";

export const eslintOptions = ["--max-warnings=0", "--no-warn-ignored"];

export function runEslintFiles(files, args, options = {}) {
  if (files.length === 0) return undefined;
  return run("eslint", [...args, ...eslintOptions, "--", ...files], options);
}

// Exit 1 means ESLint found problems; other nonzero exits mean it could not
// perform its check at all.
export function eslintCouldNotCheck(eslint) {
  return eslint && eslint.status !== 0 && eslint.status !== 1;
}

// Lint authored files once, read-only. A fix preview re-lints the fixed text
// and can misreport types on it, so list findings carrying fixes instead.
export function collectAuthoredFindings(files, options = {}) {
  const eslint = runEslintFiles(files, ["--format", "json"], {
    ...options,
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 64 * 1024 * 1024,
  });
  const couldNotCheck = eslintCouldNotCheck(eslint);
  const findings =
    eslint && !couldNotCheck
      ? JSON.parse(eslint.stdout).flatMap(({ filePath, messages }) =>
          messages.map((message) => ({ filePath, ...message })),
        )
      : [];
  const fixable = findings.filter((finding) => finding.fix);
  const refused = findings.filter((finding) => !finding.fix);
  return {
    fixable,
    refused,
    failed: Boolean(couldNotCheck) || refused.length > 0,
  };
}
