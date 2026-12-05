// Guard: host stream shapes are parsed only by the shared reader
// (native-host-stream.mjs and its stream/saved-session adapters). Every shell
// or JavaScript file under tests/ and scripts/ holding a host-event literal must be the
// reader or a listed shape writer; any other file fails, named with the
// literal it holds. A listed file that is absent or holds no literal fails
// too, so the list stays exact.
//
// Usage: node native-stream-guard.mjs [--root <git work tree>] | --writers
// (--writers prints the listed shape writers, one per line.)
// Scans Git's tracked and untracked, non-ignored files, so a new file counts
// before it is committed. Prints one FAIL line per finding; exits 1 on any.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Each literal marks a host event a reader would select on. The result forms
// are the selection (jq `select(.type == "result")`, JS `.type === "result"`)
// and the raw JSON a grep matches (`'"type":"result"'`); jq and JS object
// construction (`{type:"result"}`) writes a shape and is not a selection.
const literals = [
  ["item.started", /item\.started/],
  ["item.completed", /item\.completed/],
  ["turn.completed", /turn\.completed/],
  ["tool_call", /tool_call/],
  ["tool_use", /tool_use/],
  [
    '"subtype":"started"',
    /"subtype"\s*:\s*"started"|\.subtype\s*===?\s*["']started["']/,
  ],
  ['"type":"result"', /"type"\s*:\s*"result"/],
  ['type == "result"', /\.type\s*===?\s*["']result["']/],
];

// The shared reader may hold any literal.
const reader = new Set([
  "Distribution/evaluation/src/native-host-stream.mjs",
  "Distribution/evaluation/src/native-host-stream-adapters.mjs",
  "Distribution/evaluation/src/native-host-stream-codex-session.mjs",
]);

// Files allowed to hold literals because they write host shapes rather than
// read them. Each reason says what the file writes.
const shapeWriters = new Map([
  [
    "Distribution/tests/support/cursorTranscriptTestData.mjs",
    "builds retained Cursor transcript tool calls and results for usage-history proof",
  ],
  [
    "Distribution/tests/support/claudeTranscriptRows.mjs",
    "builds retained Claude transcript worker tool results for usage-history proof",
  ],
  [
    "Distribution/tests/support/nativeComparisonAttemptTestData.mjs",
    "writes retained Codex turn streams for comparison and archive evidence proof",
  ],
  [
    "Distribution/evaluation/tests/native-harness/guidance-native-entries.sh",
    "substitute Codex writes skill-use acknowledgment and completion for installed rejection proof",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-codex-wire-fixture.mjs",
    "writes exact current Codex wait envelopes for receipt and watch-evidence proof",
  ],
  [
    "Distribution/evaluation/tests/native-harness/native-codex-owned-proof.test.mjs",
    "writes Codex saved-session ownership and delegated command receipts for the shared reader",
  ],
  [
    "Distribution/evaluation/tests/delivery-evidence/support/delivery-evidence-aggregate-native-checks.sh",
    "builds Claude prose, started command and result shapes for reader checks",
  ],
  [
    "Distribution/evaluation/tests/delivery-evidence/delivery-evidence-amended.sh",
    "writes Claude started commands and their results for controlled sequences",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-agent-admission.sh",
    "substitute agent writing admission streams per host",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-agent-journey.sh",
    "substitute agent writing journey streams",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-agent-publication.sh",
    "substitute agent writing publication streams",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-agent-proof-scheduling.sh",
    "substitute agent writing a scheduling replay's command and result",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-agent-paused-supplier.sh",
    "substitute Codex writing one thread's turns for the paused-supplier case",
  ],
  [
    "Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-doughnut-title-precedence.sh",
    "writes a Codex session's final report for the calibration observer",
  ],
  [
    "Distribution/evaluation/tests/native-guidance-checks/support/launch-command-tests/qualify.bash",
    "substitute Codex leaving a launch-command reference outcome for qualification",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-agent-recorded.sh",
    "substitute agent writing recorded-context streams",
  ],
  [
    "Distribution/evaluation/tests/git-publication/support/git-publication-native-startup-counterexamples.sh",
    "writes the single-marker Codex stream",
  ],
  [
    "Distribution/evaluation/tests/git-publication/support/git-publication-native-owned-context-suite.sh",
    "appends started calls in each host's shape",
  ],
  [
    "Distribution/evaluation/tests/native-harness/native-run-workspace-isolation.sh",
    "writes an incomplete Cursor stream",
  ],
  [
    "Distribution/evaluation/tests/git-publication/git-publication-native-stream-fields.test.mjs",
    "builds each host's stream for field tests",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-stream-replay.mjs",
    "counterexample readers hide named events",
  ],
  [
    "Distribution/evaluation/tests/native-harness/support/native-stream-guard.mjs",
    "this guard's literal list",
  ],
  [
    "Distribution/evaluation/tests/native-harness/native-stream-replay.sh",
    "writes the guard's stray-reader counterexample",
  ],
]);

const scannedRoots = /^(?:Distribution\/(?:tests|evaluation)|scripts)\//;
const skipped = /^Distribution\/evaluation\/tests\/fixtures\/native-streams\//;
const codeExtension = /\.(?:sh|bash|mjs|js|cjs|ts)$/;
const shellShebang = /^#![^\r\n]*\b(?:sh|bash|dash|ksh|zsh)\b/;

function listFiles(root) {
  const listing = spawnSync(
    "git",
    [
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
      "--",
      "Distribution/tests",
      "Distribution/evaluation",
      "scripts",
    ],
    { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (listing.status !== 0) {
    throw new Error(`git ls-files failed in ${root}: ${listing.stderr}`);
  }
  return [...new Set(listing.stdout.split("\0"))].filter(
    (file) => scannedRoots.test(file) && !skipped.test(file),
  );
}

// Returns the code file's text, or null for prose, data, and absent files.
function codeText(root, file) {
  const path = join(root, file);
  if (!existsSync(path) || !statSync(path).isFile()) {
    return null;
  }
  const text = readFileSync(path, "utf8");
  if (
    codeExtension.test(file) ||
    (!/\.[^/]*$/.test(file) && shellShebang.test(text))
  ) {
    return text;
  }
  return null;
}

// The first host-event literal in the text, with its 1-based line, or null.
function firstLiteral(text) {
  const lines = text.split("\n");
  for (const [index, line] of lines.entries()) {
    const found = literals.find(([, pattern]) => pattern.test(line));
    if (found) {
      return { literal: found[0], line: index + 1 };
    }
  }
  return null;
}

export function guardFindings(root) {
  const findings = [];
  const holders = new Set();
  for (const file of listFiles(root)) {
    const text = codeText(root, file);
    const found = text === null ? null : firstLiteral(text);
    if (found) {
      holders.add(file);
      if (!reader.has(file) && !shapeWriters.has(file)) {
        findings.push(
          `${file}:${found.line}: host-event literal ${found.literal} outside the shared reader; read the stream through Distribution/evaluation/src/native-host-stream.mjs`,
        );
      }
    }
  }
  for (const file of shapeWriters.keys()) {
    if (!holders.has(file)) {
      findings.push(
        `${file}: listed as a shape writer but holds no host-event literal; remove it from the list`,
      );
    }
  }
  return findings;
}

const invokedDirectly = process.argv[1] === fileURLToPath(import.meta.url);
if (invokedDirectly && process.argv.includes("--writers")) {
  console.log([...shapeWriters.keys()].join("\n"));
} else if (invokedDirectly) {
  const rootFlag = process.argv.indexOf("--root");
  const root =
    rootFlag === -1
      ? fileURLToPath(new URL("../../../../..", import.meta.url))
      : process.argv[rootFlag + 1];
  const findings = guardFindings(root);
  for (const finding of findings) {
    console.log(`FAIL: ${finding}`);
  }
  process.exitCode = findings.length === 0 ? 0 : 1;
}
