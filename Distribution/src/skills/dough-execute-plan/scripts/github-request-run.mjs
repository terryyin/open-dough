// One admitted call's run of `gh` within its turn at GitHub: one process, or
// for a read whose answer `gh` withheld because it holds terminal escape
// sequences, a second one told to print them. Only a CLI that withholds them
// is ever given that flag, since an older one rejects it.

import { execFile } from "node:child_process";
import { withheldEscapeSequences } from "./github-request-printed-failure.mjs";

/** @import { GhRequestFailure } from "./github-request-answer.mjs" */
/** @import { OwnedCalls } from "./github-request-owned-calls.mjs" */

// `args` begin with `api --include`; a call that is no read may change
// something at GitHub, so it is never run twice.
/**
 * @typedef {{
 *   readonly args: readonly string[];
 *   readonly maxBufferBytes: number;
 *   readonly resource: string;
 *   readonly isRead: boolean;
 * }} GhCall
 */

// How one `gh` process ended, what it printed and when it was started.
/**
 * @typedef {{
 *   readonly error: import("node:child_process").ExecFileException | null;
 *   readonly stdout: Buffer;
 *   readonly stderr: Buffer;
 *   readonly askedAt: string;
 * }} GhEnded
 */

const allowingEscapeSequences = ([api, include, ...asked]) => [
  api,
  include,
  "--allow-escape-sequences",
  ...asked,
];

// Runs `gh` once, recorded until its process is gone and answered only
// then: execFile answers a call `signal` ends as it signals that process,
// which may still be exiting. One that cannot be recorded is ended at once,
// and its call fails.
/**
 * @param {GhCall} call
 * @param {AbortSignal} signal
 * @param {OwnedCalls} owned
 * @returns {Promise<GhEnded>}
 */
function processEnded({ args, maxBufferBytes, resource }, signal, owned) {
  const askedAt = new Date().toISOString();
  return new Promise((resolve) => {
    let gone = () => undefined;
    let exited = Promise.resolve();
    const child = execFile(
      "gh",
      [...args],
      {
        signal,
        maxBuffer: maxBufferBytes,
        encoding: "buffer",
        env: { ...process.env, GH_PROMPT_DISABLED: "1" },
      },
      (error, stdout, stderr) =>
        resolve(exited.then(() => ({ error, stdout, stderr, askedAt }))),
    );
    if (child.pid === undefined) return;
    exited = new Promise((exit) => child.once("exit", exit)).then(() => gone());
    try {
      gone = owned.started(child.pid, args, resource);
    } catch {
      child.kill("SIGKILL");
    }
  });
}

// How `call` ended: its repeat's ending when it was run again, which is then
// the whole answer. `refusalToRepeat` says why GitHub may not be asked again
// by then; the call ends with that as `unrepeated`.
/**
 * @param {GhCall} call
 * @param {{
 *   readonly signal: AbortSignal;
 *   readonly owned: OwnedCalls;
 *   readonly refusalToRepeat: () => Promise<GhRequestFailure | undefined>;
 * }} within
 * @returns {Promise<GhEnded & { readonly unrepeated?: GhRequestFailure }>}
 */
export async function ghRun(call, { signal, owned, refusalToRepeat }) {
  const first = await processEnded(call, signal, owned);
  if (
    !call.isRead ||
    !withheldEscapeSequences(first.error, first.stderr.toString("utf8"))
  )
    return first;
  const unrepeated = await refusalToRepeat();
  if (unrepeated !== undefined) return { ...first, unrepeated };
  return processEnded(
    { ...call, args: allowingEscapeSequences(call.args) },
    signal,
    owned,
  );
}
