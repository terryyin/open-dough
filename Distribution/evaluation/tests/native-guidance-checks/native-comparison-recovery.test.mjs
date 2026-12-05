// Recovery operates on kept records and real Git history, not launched pairs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { makeMe } from "../../../tests/support/makeMe.mjs";
import { git } from "../../../src/skills/dough-execute-plan/scripts/publication-git.mjs";

const entry = fileURLToPath(
  new URL("../../src/native-guidance-check.sh", import.meta.url),
);
const byteSensitive = Buffer.from([
  0x63, 0x61, 0x66, 0xc3, 0xa9, 0, 0xff, 0xe4, 0xb8, 0xad, 10,
]);
const unknownHash = "0".repeat(64);

async function keptHistory(t) {
  const data = await makeMe.aNativeComparisonRecoveryHistory
    .forCase("tiny")
    .withByteSensitiveInput(byteSensitive)
    .withAssessments(
      "echo original assessment\n",
      "echo refreshed assessment\n",
    )
    .please(t);
  const { repo, records } = data;
  const bin = join(data.root, "bin");
  mkdirSync(bin);
  const tripwire = join(bin, "started");
  writeFileSync(
    join(bin, "codex"),
    [
      "#!/usr/bin/env bash",
      'if [[ "$*" == --version ]]; then echo "codex-cli retained-fixture"; exit 0; fi',
      'touch "$RECOVERY_TRIPWIRE"',
      "exit 77",
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  const recover = (name) => {
    const file = join(records, name);
    const bytes = readFileSync(file);
    const result = spawnSync(
      "bash",
      [entry, "--recover", file, "--payload-repo", repo],
      {
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH}`,
          CODEX_HOME: join(bin, "codex-home"),
          RECOVERY_TRIPWIRE: tripwire,
        },
      },
    );
    assert.equal(
      existsSync(tripwire),
      false,
      "recovery must never launch a session",
    );
    assert.deepEqual(
      readFileSync(file),
      bytes,
      "recovery must not rewrite the retained record",
    );
    const report = Buffer.from(
      `report: ${file}, as retained; recovery never reruns or rewrites it\n`,
    );
    const offset = result.stdout.indexOf(report);
    assert.ok(offset >= 0, result.stderr.toString() + result.stdout.toString());
    assert.deepEqual(result.stdout.subarray(offset + report.length), bytes);
    return {
      status: result.status,
      observation: result.stdout.subarray(0, offset).toString(),
    };
  };
  const keep = async (name, contents) => {
    writeFileSync(join(records, name), contents);
    await git(repo, "add", "--all");
    await git(repo, "commit", "--quiet", "-m", `Keep ${name}`);
  };
  return { ...data, recover, keep };
}

function observed(result, field) {
  return result.observation
    .split("\n")
    .find((line) => line.startsWith(`${field}: `))
    ?.slice(field.length + 2);
}

// A refreshed assessment or a later move must never invent a new basis for a
// record. By including a mixed-byte file the observation also detects hashing
// text rather than the original blob bytes (and batch frame misalignment).
for (const [name, revision] of [
  ["first.txt", "original"],
  ["refreshed.txt", "refreshed"],
]) {
  test(`recovery prints the kept ${revision} record with its own exact Git basis`, async (t) => {
    const f = await keptHistory(t);
    const recovered = f.recover(name);
    assert.equal(recovered.status, 0, recovered.observation);
    assert.equal(
      observed(recovered, "named-revision"),
      `${f[revision]} holds the recorded inputs`,
    );
    assert.equal(observed(recovered, "case-basis-revision"), f[revision]);
    assert.equal(observed(recovered, "case-basis-directory"), f.currentCase);
    assert.equal(
      observed(recovered, "record-history"),
      `unchanged since ${f.keptAt[revision]}`,
    );
    assert.equal(observed(recovered, "recovery"), "pass");
    assert.match(
      observed(recovered, "rerun") ?? "",
      new RegExp(
        `^possible; from case basis ${f[revision]}, not the case as later refreshed;`,
      ),
    );
  });
}

test("recovery finds the earlier case path by hashes despite a named revision from before the rename", async (t) => {
  const f = await keptHistory(t);
  const recovered = f.recover("historical.txt");
  assert.equal(recovered.status, 0, recovered.observation);
  assert.match(
    observed(recovered, "named-revision") ?? "",
    /^.* lacks [1-9][0-9]* of the recorded inputs$/,
  );
  assert.equal(observed(recovered, "case-basis-revision"), f.historicalBasis);
  assert.equal(observed(recovered, "case-basis-directory"), f.earlierCase);
  assert.equal(observed(recovered, "recovery"), "pass");
});

function repeatedDependency(record) {
  const row = record
    .split("\n")
    .find((line) => line.endsWith("/byte-sensitive-input"));
  assert.ok(row);
  return `${row.replace("case-input-hash:", "input-hash:")}\n`;
}

test("a dependency repeated consistently by the case and supervision is recoverable", async (t) => {
  const f = await keptHistory(t);
  await f.keep("repeated.txt", f.firstBytes + repeatedDependency(f.firstBytes));
  const recovered = f.recover("repeated.txt");
  assert.equal(recovered.status, 0, recovered.observation);
  assert.equal(observed(recovered, "case-basis-revision"), f.original);
  assert.equal(observed(recovered, "recovery"), "pass");
});

test("a conflicting repeated dependency does not identify any Git basis", async (t) => {
  const f = await keptHistory(t);
  await f.keep(
    "conflicting.txt",
    f.firstBytes +
      repeatedDependency(f.firstBytes).replace(/[0-9a-f]{64}/, unknownHash),
  );
  const recovered = f.recover("conflicting.txt");
  assert.equal(recovered.status, 1, recovered.observation);
  assert.equal(observed(recovered, "case-basis-revision"), "none");
  assert.match(
    observed(recovered, "recovery-reason") ?? "",
    /no commit of this repository holds the recorded inputs/,
  );
});

test("a record with its verdict edited after it was kept is not recovered as the original observation", async (t) => {
  const f = await keptHistory(t);
  writeFileSync(
    join(f.records, "first.txt"),
    f.firstBytes.replace("verdict: preserved", "verdict: improved"),
  );
  const recovered = f.recover("first.txt");
  assert.equal(recovered.status, 1, recovered.observation);
  assert.equal(
    observed(recovered, "record-history"),
    `edited since ${f.keptAt.original} (2 versions)`,
  );
  assert.match(
    observed(recovered, "recovery-reason") ?? "",
    /changed after it was added/,
  );
});

test("a record naming an input whose bytes no commit holds cannot recover its basis", async (t) => {
  const f = await keptHistory(t);
  const unmatched = f.firstBytes.replace(
    /(case-input-hash: )[0-9a-f]{64}( .*\/assess\.bash)/,
    `$1${unknownHash}$2`,
  );
  await f.keep("unmatched.txt", unmatched);
  const recovered = f.recover("unmatched.txt");
  assert.equal(recovered.status, 1, recovered.observation);
  assert.equal(
    observed(recovered, "named-revision"),
    `${f.original} lacks 1 of the recorded inputs`,
  );
  assert.equal(observed(recovered, "case-basis-revision"), "none");
  assert.match(
    observed(recovered, "recovery-reason") ?? "",
    /no commit of this repository holds the recorded inputs/,
  );
});
