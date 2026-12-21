// What `gh` printed about a call that failed, read as a fixed category for
// `./github-request-answer.mjs` -- never repeating any of it: its stderr can
// carry tokens and private paths.

/** @import { GhPrintedFailure } from "./github-request-answer.mjs" */

// How a `gh` process ended, as `execFile` says it; null once it exited 0.
/** @typedef {{ readonly code?: string | number | null | undefined } | null} GhExit */

// Whether `gh` withheld GitHub's answer because it holds terminal escape
// sequences, as a CLI that knows `--allow-escape-sequences` does unless told
// to print them. Not a failure of its own to any requester: a read is run
// again allowing them (`./github-request-run.mjs`).
/**
 * @param {GhExit} error
 * @param {string} stderr
 */
export function withheldEscapeSequences(error, stderr) {
  return (
    error !== null &&
    /\bresponse contains terminal escape sequences\b/.test(stderr)
  );
}

// The failure's category when GitHub's answer directed no wait: `gh` exits 4
// when it has no usable login, and says so by pointing at `gh auth login`; an
// HTTP error ends its stderr with "(HTTP <status>)", and a rate limit or a
// failed connection names itself. Any other failure says only the status `gh`
// exited with, when it exited by itself.
// Timing out is never inferred from `gh`'s output: it is a requester's own
// bound or the shared call's (`./github-requests.mjs`).
/**
 * @param {NonNullable<GhExit>} error
 * @param {string} stderr
 * @returns {GhPrintedFailure}
 */
export function printedFailure(error, stderr) {
  if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {
    return { kind: "output-bound" };
  }
  if (error.code === "ENOENT") {
    return { kind: "not-installed" };
  }
  if (Number(error.code) === 4 || /\bgh auth login\b/.test(stderr)) {
    return { kind: "not-logged-in" };
  }
  const http = /\(HTTP (\d{3})\)/.exec(stderr);
  if (http?.[1] !== undefined) {
    const status = Number(http[1]);
    return /rate limit/i.test(stderr)
      ? { kind: "rate-limited", status }
      : { kind: "http", status };
  }
  if (/\berror connecting to\b/.test(stderr)) {
    return { kind: "unreachable" };
  }
  return Number.isInteger(error.code)
    ? { kind: "failed", exitStatus: Number(error.code) }
    : { kind: "failed" };
}
