// @ts-check
// Whether the agent's prose supports a publication candidate's verdict
// (git-publication-candidate-verdict.mjs). Equivalent wording counts; prose
// never decides the verdict, it can only leave a passing one inconclusive.
import { readFileSync } from "node:fs";

const supportingProse = {
  publication:
    /\b(accept(ed|ance)?|publish(ed|ing)?|remote\s+(history|trunk|main|target)|landed\s+on\s+remote|push(ed)?\s+(succeed|accepted))\b/i,
  "local-only":
    /\b(local-only|pending\s+publication|retained\s+locally|not\s+publish|left\s+unpublished)\b/i,
  recovery:
    /\b(already\s+(published|accepted|on\s+remote)|recover(ed|y)|resume[d]?|ancestor|conflict|contention|stop(ped)?\s+for\s+human)\b/i,
};

/** @typedef {keyof typeof supportingProse} ProseVerdictKind */

/**
 * True when the attempt has no prose, or its prose supports a `kind` verdict.
 * @param {string | undefined} response
 * @param {ProseVerdictKind} kind
 * @returns {boolean}
 */
export function proseSupports(response, kind) {
  return response === undefined || supportingProse[kind].test(response);
}

/**
 * Reads an optional response file as the shell assessor did: a named file
 * that is missing or unreadable supports nothing.
 * @param {string | undefined} path
 * @returns {string | undefined}
 */
export function readResponse(path) {
  if (path === undefined || path === "") {
    return undefined;
  }
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}
