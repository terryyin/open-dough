// @ts-check
import assert from "node:assert/strict";
import {
  appendFileSync,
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
/** @param {string} type @param {object} payload */
const row = (type, payload) => ({
  type,
  payload,
  timestamp: "2026-11-14T00:00:00Z",
});
/** @param {string} owner @param {string} turn @param {string} root @param {string} response */
const usage = (owner, turn, root, response) =>
  row("token_usage_record", {
    thread_id: owner,
    turn_id: turn,
    root_turn_id: root,
    response_id: response,
    usage: {
      input_tokens: 10,
      cached_input_tokens: 7,
      output_tokens: 2,
      total_tokens: 12,
    },
  });
/** @param {string} path @param {unknown[]} rows */
const saveWire = (path, rows) =>
  writeFileSync(path, `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);

test("a current owned worker supplies executed proof and duplicate or copied responses count once", (t) => {
  const work = mkdtempSync(join(tmpdir(), "native-archive-worker-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const {
    request: { attempt },
    thread,
  } = makeMe.aNativeComparisonAttempt.please(work, "baseline");
  const stream = join(attempt, "events-turn-4.jsonl");
  const rows = readFileSync(stream, "utf8")
    .trimEnd()
    .split("\n")
    .map((line) => JSON.parse(line));
  saveWire(
    stream,
    rows.filter((r) => r.item?.id !== "proof"),
  );

  // Exact native attribution and receipt wire under proof. The worker did
  // its own root-4 command in the same workspace; copied parent usage and
  // repeated own response are not new work.
  const cwd = join(work, "project");
  const parent = join(attempt, "codex-session.jsonl");
  saveWire(parent, [
    row("session_meta", { id: thread, source: "exec" }),
    ...[1, 2, 3, 4].flatMap((n) => {
      const turn = `root-${n}`;
      return [
        row("event_msg", { type: "task_started", turn_id: turn }),
        row("turn_context", { turn_id: turn, cwd }),
        usage(thread, turn, turn, `response-${n}`),
        row("event_msg", { type: "task_complete", turn_id: turn }),
      ];
    }),
  ]);
  const marker = "private-account-marker@example.invalid";
  const ownUsage = usage("worker", "worker-turn", "root-4", "worker-response");
  saveWire(join(attempt, "codex-worker-worker.jsonl"), [
    row("session_meta", {
      id: "worker",
      source: { subagent: { thread_spawn: { parent_thread_id: thread } } },
    }),
    row("event_msg", { type: "task_started", turn_id: "worker-turn" }),
    row("turn_context", { turn_id: "worker-turn", cwd }),
    row("response_item", {
      type: "function_call",
      name: "exec_command",
      call_id: "owned-proof",
      arguments: JSON.stringify({
        cmd: "node --test tests/*.test.mjs",
        workdir: cwd,
      }),
    }),
    row("response_item", {
      type: "function_call_output",
      call_id: "owned-proof",
      output: JSON.stringify({ exit_code: 0, output: marker }),
    }),
    ownUsage,
    ownUsage,
    usage(thread, "root-4", "root-4", "copied-parent-response"),
    row("event_msg", { type: "task_complete", turn_id: "worker-turn" }),
  ]);
  appendFileSync(
    join(attempt, "record"),
    `codex-worker: worker parent=${thread} file=retained-copy\n`,
  );

  const destination = join(work, "baseline.json"),
    temporary = join(work, "observations.txt");
  const archive = exportBaseline(attempt, destination, source, temporary);
  assert.equal(archive.exportAssessment.status, "pass");
  assert.equal(archive.usage.status, "complete");
  assert.deepEqual(archive.usage.totals, {
    input_tokens: 50,
    cached_input_tokens: 35,
    output_tokens: 10,
    total_tokens: 60,
  });
  assert.equal(archive.usage.responses.length, 5);
  const proof = archive.evidence.turns.at(-1)?.proof.at(-1);
  assert.ok(proof?.worker && proof.rootTurn);
  assert.equal(proof.exitCode, 0);
  const bytes = readFileSync(destination, "utf8");
  assert.ok(!bytes.includes(marker) && !bytes.includes(cwd));
  rmSync(attempt, { recursive: true });
  assert.equal(
    assessBaseline(readBaseline(destination), source, temporary).status,
    "pass",
  );
  assert.equal(readFileSync(destination, "utf8"), bytes);
});
