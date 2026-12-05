// @ts-check
import assert from "node:assert/strict";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  assessBaseline,
  exportBaseline,
  readBaseline,
} from "../../src/native-comparison-archive.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const source = fileURLToPath(new URL("../../../..", import.meta.url));

/** @param {import("node:test").TestContext} t
 * @param {import("../../../tests/support/nativeComparisonAttemptTestData.mjs").NativeComparisonAttemptBuilder} [builder] */
function retained(t, builder = makeMe.aNativeComparisonAttempt) {
  const work = mkdtempSync(join(tmpdir(), "native-archive-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const f = builder.please(work, "baseline");
  return {
    ...f,
    work,
    attempt: f.request.attempt,
    destination: join(work, "baseline.json"),
    temporary: join(work, "current-observations.txt"),
  };
}

/** @typedef {ReturnType<typeof retained>} Capture */
/** @param {Capture} f @param {string} [input] @param {string} [destination] */
function save(f, input = f.attempt, destination = f.destination) {
  return exportBaseline(input, destination, source, f.temporary);
}

/** @param {Capture} f @param {string} [path] */
function reassess(f, path = f.destination) {
  return assessBaseline(readBaseline(path), source, f.temporary);
}

/** @param {Capture} f @param {string} before @param {string} after */
function replaceObservation(f, before, after) {
  const file = join(f.attempt, "observations.txt");
  const text = readFileSync(file, "utf8");
  assert.ok(text.includes(before), before);
  writeFileSync(file, text.replace(before, after));
}

test("a complete remote-changing failure stays replayable after raw cleanup", (t) => {
  const f = retained(t);
  replaceObservation(f, "turn-4-remote: unchanged", "turn-4-remote: changed");
  replaceObservation(f, "assessment-status: pass", "assessment-status: fail");

  const archive = save(f);
  assert.equal(archive.capture.complete, true);
  assert.equal(archive.capture.originalAssessment, "fail");
  assert.equal(archive.exportAssessment.status, "fail");
  assert.match(archive.exportAssessment.reason, /turn 4 changed the remote/);
  assert.equal(archive.observations["turn-4-remote"], "changed");
  assert.equal(
    archive.exportAssessment.sourceRecordHash,
    archive.capture.recordHash,
  );
  const before = readFileSync(f.destination);

  rmSync(join(f.work, "attempts"), { recursive: true });
  const assessment = reassess(f);
  assert.equal(assessment.status, "fail");
  assert.equal(assessment.sourceIntegrity, archive.integrity);
  assert.match(assessment.assessorHash, /^[0-9a-f]{64}$/);
  assert.deepEqual(readFileSync(f.destination), before);
});

test("a retained quiet passing arm preserves the frozen payload and unknown usage", (t) => {
  const revision = "e".repeat(40);
  const f = retained(t, makeMe.aNativeComparisonAttempt.withPayload(revision));
  replaceObservation(f, "turn-1-commands: 2", "turn-1-commands: 1");
  const archive = save(f);

  assert.equal(archive.payload.revision, revision);
  assert.equal(archive.observations["turn-1-commands"], "1");
  assert.equal(archive.exportAssessment.status, "pass");
  assert.ok(archive.evidence.turns.at(-1)?.proof.length);
  assert.equal(archive.usage.status, "unknown");
  assert.equal(archive.usage.totals, null);
  const before = readFileSync(f.destination);
  rmSync(f.attempt, { recursive: true });

  assert.equal(reassess(f).status, "pass");
  assert.deepEqual(readFileSync(f.destination), before);
});

test("a claimed pass without actually executed proof cannot be saved", (t) => {
  const f = retained(t);
  const file = join(f.attempt, "events-turn-4.jsonl");
  const rows = readFileSync(file, "utf8")
    .trimEnd()
    .split("\n")
    .map((line) => JSON.parse(line));
  writeFileSync(
    file,
    `${rows
      .filter((row) => row.item?.id !== "proof")
      .map((row) => JSON.stringify(row))
      .join("\n")}\n`,
  );

  assert.throws(() => save(f), /lacks decisive owned proof/);
  assert.equal(existsSync(f.destination), false);
});

test("an empty independent proof receipt cannot become a passing observation", (t) => {
  const f = retained(t);
  writeFileSync(join(f.attempt, "case-evidence/proof-4.exit"), "");

  assert.throws(() => save(f), /malformed independent proof receipt/);
  assert.equal(existsSync(f.destination), false);
});

test("a stopped attempt cannot become durable completed evidence", (t) => {
  const f = retained(
    t,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      2,
      "failed",
      "truncated terminal stream",
    ),
  );
  // A historical assessment claim alone cannot change the stopped stream.
  appendFileSync(
    join(f.attempt, "observations.txt"),
    "assessment-status: fail\n",
  );

  assert.throws(() => save(f), /stopped before its outcome was judged/);
  assert.equal(existsSync(f.destination), false);
});

test("account-bearing rows and absolute paths stay out of an export", (t) => {
  const f = retained(t);
  const marker = "private-account-marker@example.invalid";
  const path = "/Users/private/codex-home/session.jsonl";
  appendFileSync(
    join(f.attempt, "record"),
    `account-id: ${marker}\ncodex-session-file: ${path}\n`,
  );
  appendFileSync(
    join(f.attempt, "codex-session.jsonl"),
    `${JSON.stringify({ type: "account_metadata", account: marker, path })}\n`,
  );
  appendFileSync(
    join(f.attempt, "observations.txt"),
    `turn-4-output: ${marker}\nturn-4-workspace: ${path}\n`,
  );

  assert.equal(save(f).exportAssessment.status, "pass");
  const bytes = readFileSync(f.destination, "utf8");
  assert.ok(!bytes.includes(marker));
  assert.ok(!bytes.includes(path));
});

test("an existing archive cannot be overwritten from a raw attempt or compact copy", (t) => {
  const f = retained(t);
  save(f);
  const before = readFileSync(f.destination);
  assert.throws(() => save(f), /refusing to overwrite/);
  assert.deepEqual(readFileSync(f.destination), before);
  const copied = join(f.work, "copy.json");
  save(f, f.destination, copied);
  const copyBefore = readFileSync(copied);

  assert.throws(() => save(f, f.destination, copied), /refusing to overwrite/);
  assert.deepEqual(readFileSync(copied), copyBefore);
});

test("a compact archive copy retains source bytes, capture facts and integrity", (t) => {
  const f = retained(t);
  const archive = save(f);
  const original = join(f.work, "pretty.json");
  const before = `${JSON.stringify(archive, null, 2)}\n`;
  writeFileSync(original, before);
  rmSync(f.attempt, { recursive: true });
  const copied = join(f.work, "copy.json");

  const compact = save(f, original, copied);
  assert.deepEqual(compact, JSON.parse(before));
  assert.equal(readFileSync(copied, "utf8").trimEnd().split("\n").length, 1);
  assert.equal(readFileSync(original, "utf8"), before);
  const assessment = reassess(f, copied);
  assert.equal(assessment.status, "pass");
  assert.equal(assessment.sourceIntegrity, archive.integrity);
});

test("malformed or tampered evidence cannot be assessed or copied", (t) => {
  const f = retained(t);
  const malformed = join(f.work, "malformed.json");
  writeFileSync(malformed, '{"schema":');
  assert.throws(() => reassess(f, malformed));
  assert.throws(() => save(f, malformed));
  assert.equal(existsSync(f.destination), false);
  const archive = save(f);
  const tampered = join(f.work, "tampered.json");
  writeFileSync(
    tampered,
    JSON.stringify({
      ...archive,
      observations: { ...archive.observations, "turn-1-commands": "9" },
    }),
  );
  assert.throws(() => reassess(f, tampered), /integrity does not match/);
  const copy = join(f.work, "copy.json");
  assert.throws(() => save(f, tampered, copy), /integrity does not match/);
  assert.equal(existsSync(copy), false);
});

test("export of a pair follows its actual retained arm and frozen payload", (t) => {
  const f = retained(t);
  const candidate = makeMe.aNativeComparisonAttempt
    .withPayload("f".repeat(40))
    .please(f.work, "candidate");
  const pair = join(f.work, "pair");
  mkdirSync(pair);
  writeFileSync(
    join(pair, "record"),
    "comparison: yes\nbaseline-attempt: attempts/baseline\ncandidate-attempt: attempts/candidate\n",
  );

  assert.equal(save(f, pair).payload.revision, f.payload);
  const actual = exportBaseline(
    pair,
    join(f.work, "candidate.json"),
    source,
    f.temporary,
    "candidate",
  );
  assert.equal(actual.payload.revision, candidate.payload);
  assert.equal(actual.exportAssessment.status, "pass");
});
