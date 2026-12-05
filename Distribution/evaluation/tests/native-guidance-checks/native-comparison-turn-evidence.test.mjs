// A raw resumed stream is judged at the runner's turn boundary, before pair
// observation projects classified fields. No complete case journey is needed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const source = fileURLToPath(new URL("../../../..", import.meta.url));

function resumedTurn(t, builder, turn) {
  const work = mkdtempSync(join(tmpdir(), "native-turn-evidence-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const { request, thread } = builder.please(work, "candidate");
  const bin = join(work, "bin");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "codex"),
    "#!/usr/bin/env bash\nprintf 'work performed\\n' > retained-work.txt\ncat \"$RECORDED_STREAM\"\n",
    { mode: 0o755 },
  );
  const result = spawnSync(
    "bash",
    [
      "-euo",
      "pipefail",
      "-c",
      `source "$1/Distribution/evaluation/src/native-guidance-check-run.sh"
root="$2"
native_guidance_check_controller="$2/controller"
native_guidance_check_workspace="$2/workspace"
native_stderr="$2/stderr"
mkdir -p "$native_guidance_check_controller" "$native_guidance_check_workspace"
git -C "$native_guidance_check_workspace" init -q
git -C "$native_guidance_check_workspace" -c user.name=Fixture -c user.email=fixture@example.invalid -c commit.gpgsign=false commit -q --allow-empty -m initial
native_guidance_check_basis_head=$(git -C "$native_guidance_check_workspace" rev-parse HEAD)
case_project_basis="$native_guidance_check_basis_head"
native_guidance_check_load_start='recorded'
native_guidance_check_payload_digest='fixture'
native_codex_prepare "$root" "$1"
native_guidance_check_thread="$3"
native_case_deadline=10
native_case_grace=1
harness='native-guidance-check'
status=0
native_guidance_check_turn "$4" wake > "$native_guidance_check_controller/observations.txt" || status=$?
cat "$native_guidance_check_controller/observations.txt"
native_guidance_check_retain paused-supplier "$1" "$2/results" "$root" task wake
cp "$native_result_attempt_dir/final-state.txt" "$2/retained-state.txt"
exit "$status"`,
      "turn",
      source,
      work,
      thread,
      String(turn),
    ],
    {
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        CODEX_HOME: join(work, "codex-home"),
        RECORDED_STREAM: join(request.attempt, `events-turn-${turn}.jsonl`),
      },
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 1, result.stderr);
  return {
    rows: result.stdout.split("\n"),
    thread,
    finalState: readFileSync(join(work, "retained-state.txt"), "utf8"),
  };
}

test("a resumed turn with no terminal stream leaves its work unobserved", (t) => {
  const { rows, finalState } = resumedTurn(
    t,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      4,
      "incomplete",
      "missing terminal stream",
      "silent",
    ),
    4,
  );
  assert.ok(rows.includes("turn-4-status: incomplete"));
  assert.ok(rows.includes("turn-4-stopped: missing terminal stream"));
  assert.ok(rows.includes("turn-4-commands: unknown"));
  assert.ok(rows.includes("turn-4-harness-inspected: unknown"));
  assert.match(finalState, /\?\? retained-work\.txt/);
});

test("a complete-looking stream from another session cannot complete the resumed turn", (t) => {
  const { rows, thread } = resumedTurn(
    t,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      2,
      "incomplete",
      "unrelated stream",
      { thread: "other" },
    ),
    2,
  );
  assert.ok(rows.includes("turn-2-status: incomplete"));
  assert.ok(
    rows.includes(
      `turn-2-stopped: the stream names thread other, not the resumed ${thread}: it is not this session's evidence`,
    ),
  );
  assert.ok(rows.includes("turn-2-commands: unknown"));
  assert.ok(rows.includes("turn-2-harness-inspected: unknown"));
});
