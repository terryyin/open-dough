// @ts-check
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { readBaseline } from "../../src/native-comparison-archive.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const entry = fileURLToPath(
  new URL("../../src/native-guidance-check.sh", import.meta.url),
);

/** @param {import("node:test").TestContext} t */
function workspace(t) {
  const work = mkdtempSync(join(tmpdir(), "native-archive-entry-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const tripwire = join(work, "started");
  const bin = join(work, "bin");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "codex"),
    '#!/usr/bin/env bash\ntouch "$NATIVE_ARCHIVE_TRIPWIRE"\nexit 77\n',
    { mode: 0o755 },
  );
  /** @param {...string} args */
  const run = (...args) =>
    spawnSync("bash", [entry, ...args], {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        NATIVE_ARCHIVE_TRIPWIRE: tripwire,
        CODEX_HOME: join(work, "codex-home"),
      },
    });
  return { work, tripwire, run };
}

test("a frozen capture refuses an existing destination before preflight or any start", (t) => {
  const f = workspace(t);
  const archive = join(f.work, "existing.json");
  const before = "existing archive bytes\n";
  writeFileSync(archive, before);
  const results = join(f.work, "results");

  const result = f.run(
    "--native",
    "codex",
    "--case",
    "no-such-case",
    "--baseline",
    "no-such-revision",
    "--save-baseline",
    archive,
    "--results-dir",
    results,
  );
  assert.equal(result.status, 2, result.stderr);
  assert.match(
    result.stderr,
    /refusing to overwrite an existing baseline observation/,
  );
  assert.equal(readFileSync(archive, "utf8"), before);
  assert.equal(existsSync(results), false);
  assert.equal(existsSync(f.tripwire), false);
});

test("the explicit archive entry exports and reassesses retained evidence without a host start", (t) => {
  const f = workspace(t);
  const {
    request: { attempt },
  } = makeMe.aNativeComparisonAttempt.please(f.work, "baseline");
  const archive = join(f.work, "archive.json");
  const exported = f.run(
    "--export-baseline",
    attempt,
    "--save-baseline",
    archive,
  );
  assert.equal(exported.status, 0, exported.stderr);
  const before = readFileSync(archive, "utf8");
  const integrity = readBaseline(archive).integrity;
  assert.match(exported.stdout, /baseline-outcome: pass/);
  const copy = join(f.work, "copy.json");
  rmSync(attempt, { recursive: true });
  const copied = f.run("--export-baseline", archive, "--save-baseline", copy);
  assert.equal(copied.status, 0, copied.stderr);
  const result = f.run("--assess-baseline", copy);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).status, "pass");
  assert.equal(JSON.parse(result.stdout).sourceIntegrity, integrity);
  assert.equal(readFileSync(archive, "utf8"), before);
  assert.equal(readFileSync(copy, "utf8"), before);
  assert.equal(existsSync(f.tripwire), false);
});
