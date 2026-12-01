// A run owner whose demanded Codex layout fails mid-clone removes only that
// layout's partial preparation: the completed Claude layout stays the same
// readable root for every later origin, and closing the owner removes both.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, expect, test } from "vitest";
import { appendedRecords } from "../../test-support/support/appendedRecords.ts";
import {
  requestRunArtifact,
  startRunArtifacts,
} from "../../test-support/support/runArtifacts.ts";
import { startOrigin } from "../../test-support/support/startOrigin.ts";
import { fixtureFiles } from "../../test-support/support/startOriginObservation.ts";
import {
  startOriginArtifactKey,
  startOriginArtifacts,
} from "../../test-support/support/startOriginPreparation.ts";

let trace: string;
let brokenRecord: string;
let closeOwner: () => Promise<void>;

beforeEach(async ({ onTestFinished }) => {
  const directory = mkdtempSync(path.join(tmpdir(), "dough-artifact-demand-"));
  const inherited = Object.fromEntries(
    [
      "PATH",
      "LC_ALL",
      "DOUGH_ARTIFACT_PROOF_REAL_GIT",
      "DOUGH_ARTIFACT_PROOF_BROKEN_ORIGIN",
      "OPEN_DOUGH_DASHBOARD_ARTIFACT_TRACE",
    ].map((name) => [name, process.env[name]]),
  );
  onTestFinished(() => {
    for (const [name, value] of Object.entries(inherited)) {
      if (value === undefined) Reflect.deleteProperty(process.env, name);
      else process.env[name] = value;
    }
    rmSync(directory, { recursive: true, force: true });
  });
  trace = path.join(directory, "artifacts.jsonl");
  brokenRecord = path.join(directory, "broken-origin");
  // Resolved before the shim shadows it on PATH.
  const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  writeFileSync(
    path.join(directory, "git"),
    [
      "#!/bin/sh",
      "set -eu",
      'if [ "$1" = clone ] && [ "$2" = --bare ] && [ "$3" = --no-local ]; then',
      '  case "$5" in',
      "    */codex)",
      '      mkdir "$5"',
      '      touch "$5/partial"',
      '      printf "%s\\n" "$5" > "$DOUGH_ARTIFACT_PROOF_BROKEN_ORIGIN"',
      "      ;;",
      "  esac",
      "fi",
      'exec "$DOUGH_ARTIFACT_PROOF_REAL_GIT" "$@"',
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  process.env["PATH"] = [directory, process.env["PATH"]].join(path.delimiter);
  process.env["LC_ALL"] = "C";
  process.env["DOUGH_ARTIFACT_PROOF_REAL_GIT"] = realGit;
  process.env["DOUGH_ARTIFACT_PROOF_BROKEN_ORIGIN"] = brokenRecord;
  process.env["OPEN_DOUGH_DASHBOARD_ARTIFACT_TRACE"] = trace;
  const close = await startRunArtifacts(new Map(startOriginArtifacts()));
  let closed: Promise<void> | undefined;
  closeOwner = () => {
    closed ??= close();
    return closed;
  };
  onTestFinished(() => closeOwner());
});

test("a failed Git preparation cannot remove a different completed layout", async () => {
  const claude = startOriginArtifactKey("claude");
  const codex = startOriginArtifactKey("codex");
  const first = await startOrigin();
  try {
    const prepared = await requestRunArtifact(claude);
    assert(prepared);
    const before = fixtureFiles(prepared);
    const baseline = await first.originGit("rev-parse", "main");
    await expect(startOrigin(undefined, { host: "codex" })).rejects.toThrow(
      /Could not prepare dashboard artifact start-origin-codex:.*already exists and is not an empty directory/s,
    );
    // The failed layout's partial preparation is gone before the owner closes.
    const broken = path.dirname(readFileSync(brokenRecord, "utf8").trim());
    expect(existsSync(broken)).toBe(false);
    // The completed layout is the same root with the same bytes.
    expect(await requestRunArtifact(claude)).toBe(prepared);
    expect(fixtureFiles(prepared)).toEqual(before);
    const later = await startOrigin();
    try {
      expect(await later.originGit("rev-parse", "main")).toBe(baseline);
      await later.originGit("fsck", "--full");
    } finally {
      later.cleanup();
    }
  } finally {
    first.cleanup();
  }

  // Closing the owner removes every layout it prepared, as its trace shows.
  await closeOwner();
  const layouts = appendedRecords<{
    event: string;
    key: string;
    directory?: string;
  }>(readFileSync(trace, "utf8")).filter(
    ({ key }) => key === claude || key === codex,
  );
  const started = layouts.filter(({ event }) => event === "start");
  expect(started.map(({ key }) => key)).toEqual([claude, codex]);
  const paths = started.flatMap((entry) => entry.directory ?? []);
  expect(new Set(paths).size).toBe(2);
  expect(paths.map((artifactPath) => existsSync(artifactPath))).toEqual([
    false,
    false,
  ]);
  expect(
    layouts.filter(({ event }) => event === "complete").map(({ key }) => key),
  ).toEqual([claude]);
});
