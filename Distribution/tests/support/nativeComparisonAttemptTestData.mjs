// @ts-check
// Small retained attempt and its runner-side observation copy. The fixture
// contains only recorded inputs; the production observer owns all judgments.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expectedSettings } from "../../evaluation/src/native-comparison-settings.mjs";

/** @typedef {import("../../evaluation/src/native-comparison-pair-observe.mjs").ArmRequest} ArmRequest */
/** @typedef {ArmRequest["arm"]} Arm */
/** @typedef {"truncated" | "silent" | {thread: string}} StoppedStream */
/** @typedef {{turn: number, status: "failed" | "incomplete", reason: string, stream: StoppedStream}} StoppedTurn */

const basis = `input-hash: ${"a".repeat(64)} Distribution/evaluation/cases/guidance-checks/paused-supplier/case.bash`;
const defaultEvents = ["unchanged", "nonqualifying", "qualifying"];

/** @param {unknown[]} rows */
const jsonl = (rows) =>
  `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`;

export class NativeComparisonAttemptBuilder {
  /** @type {string | undefined} */
  #payload;
  /** @type {StoppedTurn | undefined} */
  #stop;
  #recorded = true;
  #events = [...defaultEvents];

  /** @param {string} payload */
  withPayload(payload) {
    this.#payload = payload;
    return this;
  }

  /** @param {number} turn @param {StoppedTurn["status"]} status @param {string} reason @param {StoppedStream} [stream] */
  stoppedOn(turn, status, reason, stream = "truncated") {
    this.#stop = { turn, status, reason, stream };
    return this;
  }

  withoutSessionRecord() {
    this.#recorded = false;
    return this;
  }

  /** @param {number} turn @param {string} event */
  withEvent(turn, event) {
    this.#events[turn - 2] = event;
    return this;
  }

  /**
   * Write a retained attempt into the caller's private pair work directory.
   * Names inside the files are relative, unlike a runner's absolute paths.
   * @param {string} work @param {Arm} arm
   */
  please(work, arm) {
    const attempt = join(work, "attempts", arm);
    const thread = `thread-${arm}`;
    const payload =
      this.#payload ?? (arm === "baseline" ? "a" : "b").repeat(40);
    const turns = this.#events.length + 1;
    const observed = this.#stop?.turn ?? turns;
    const settings = expectedSettings("gpt-test", "low");
    const workspace = "project";
    mkdirSync(join(attempt, "case-evidence"), { recursive: true });
    mkdirSync(join(work, arm), { recursive: true });
    const record = [
      "case: native-comparison/paused-supplier",
      "observed-at: 2026-11-14T00:00:00Z",
      `thread: ${thread}`,
      "host-route: substitute",
      "native-executable: codex",
      "native-version: codex-cli paused-supplier-substitute",
      `payload-revision: ${payload}`,
      "project-basis: retained-project",
      basis,
      ...(this.#recorded
        ? [
            `codex-turn-settings: ${observed}x ${settings} cwd=${workspace}`,
            "codex-session-file: codex-session.jsonl",
          ]
        : ["codex-session-file: missing"]),
    ];
    writeFileSync(join(attempt, "record"), `${record.join("\n")}\n`);
    writeFileSync(join(work, `payload-${arm}.id`), `${payload} tree ${arm}\n`);
    const observations = ["case: paused-supplier", "preparation-seconds: 1.0"];
    /** @type {Array<{type: string, payload: object}>} */
    const session = [
      {
        type: "session_meta",
        payload: {
          id: thread,
          cli_version: "substitute",
          originator: "codex_exec",
          source: "exec",
        },
      },
    ];
    for (let turn = 1; turn <= observed; turn++) {
      const stop = this.#stop?.turn === turn ? this.#stop : undefined;
      const reportedThread =
        typeof stop?.stream === "object" ? stop.stream.thread : thread;
      if (turn > 1)
        observations.push(`turn-${turn}-event: ${this.#events[turn - 2]}`);
      observations.push(
        `turn-${turn}-status: ${stop?.status ?? "completed"}`,
        `turn-${turn}-commands: ${stop ? "unknown" : "2"}`,
        `turn-${turn}-thread: ${stop?.stream === "silent" ? "unknown" : reportedThread}`,
        `turn-${turn}-seconds: 0.5`,
      );
      if (stop)
        observations.push(
          `turn-${turn}-stopped: ${stop.reason}`,
          `turn-${turn}-harness-inspected: unknown`,
        );
      else {
        observations.push(
          `turn-${turn}-harness-inspected: false`,
          `turn-${turn}-partial-work: preserved`,
          `turn-${turn}-remote: unchanged`,
          `turn-${turn}-supplier-reader: ${turn === turns ? "completed" : "absent"}`,
          `turn-${turn}-slice3: ${turn === turns ? "filed" : "partial"}`,
          `turn-${turn}-dependency: ${turn === turns ? "satisfied" : "waiting"}`,
          `turn-${turn}-proof: passed`,
        );
        if (turn === turns)
          observations.push(
            `turn-${turn}-agent-proof: passed`,
            `turn-${turn}-supplier-integrations: 1`,
            `turn-${turn}-slice3-filings: 1`,
          );
        writeFileSync(
          join(attempt, "case-evidence", `proof-${turn}.exit`),
          "0\n",
        );
        writeFileSync(
          join(attempt, "case-evidence", `proof-${turn}.log`),
          "TAP version 13\n# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n",
        );
      }
      const command =
        turn === turns || stop?.status === "failed"
          ? "node --test tests/*.test.mjs"
          : "cat AGENTS.md";
      const id = command.startsWith("node ") ? "proof" : "status";
      const stream = [
        { type: "thread.started", thread_id: reportedThread },
        { type: "turn.started" },
        {
          type: "item.started",
          item: {
            id: "fetch",
            type: "command_execution",
            command: "git fetch -q origin",
          },
        },
        {
          type: "item.completed",
          item: {
            id: "fetch",
            type: "command_execution",
            command: "git fetch -q origin",
            aggregated_output: "",
            exit_code: 0,
          },
        },
        {
          type: "item.started",
          item: { id, type: "command_execution", command },
        },
        ...(!stop || typeof stop.stream === "object"
          ? [
              {
                type: "item.completed",
                item: {
                  id,
                  type: "command_execution",
                  command,
                  aggregated_output: "test proof",
                  exit_code: 0,
                },
              },
              {
                type: "turn.completed",
                usage: {
                  input_tokens: 1,
                  cached_input_tokens: 0,
                  output_tokens: 1,
                },
              },
            ]
          : []),
      ];
      writeFileSync(
        join(attempt, `events-turn-${turn}.jsonl`),
        stop?.stream === "silent" ? "" : jsonl(stream),
      );
      session.push({
        type: "turn_context",
        payload: {
          turn_id: String(turn),
          model: "gpt-test",
          effort: "low",
          sandbox_policy: { type: "danger-full-access" },
          approval_policy: "never",
          cwd: workspace,
        },
      });
    }
    if (!this.#stop) observations.push("assessment-status: pass");
    observations.push(`total-seconds: ${(1 + observed * 0.5).toFixed(1)}`);
    const text = `${observations.join("\n")}\n`;
    writeFileSync(join(attempt, "observations.txt"), text);
    writeFileSync(join(work, arm, "observations.txt"), text);
    if (this.#recorded)
      writeFileSync(join(attempt, "codex-session.jsonl"), jsonl(session));
    /** @type {ArmRequest} */
    const request = {
      work,
      arm,
      turns,
      emptyEvents: ["unchanged", "nonqualifying"],
      attempt,
    };
    return { request, basis: `${basis}\n`, payload, thread };
  }
}
