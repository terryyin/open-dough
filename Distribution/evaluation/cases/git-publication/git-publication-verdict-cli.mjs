// @ts-check
// The wire between the shell assessor
// (git-publication-native-assess.sh `git_publication_assess_verdict`) and
// each journey verdict: the verdict CLI judges the retained `key: value`
// observations file named by its first argument and prints the verdict as
// `key: value` lines. `assessment-fields-read` names every observation field
// the verdict read, so corpus replay can tell retained observations that lack
// one.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * @typedef {object} JourneyVerdict
 * @property {"pass" | "fail" | "inconclusive"} status
 * @property {string} reason
 * @property {string[]} [fieldsRead] the observation fields read, in order,
 *   when the verdict reads only some of its fields
 */

/**
 * @param {string} reason
 * @returns {JourneyVerdict}
 */
export const pass = (reason) => ({ status: "pass", reason });

/**
 * @param {string} reason
 * @returns {JourneyVerdict}
 */
export const fail = (reason) => ({ status: "fail", reason });

/**
 * The failure when the native stream did not complete, else undefined.
 * @param {string} streamStatus
 * @returns {JourneyVerdict | undefined}
 */
export const incompleteStream = (streamStatus) =>
  streamStatus === "complete"
    ? undefined
    : fail(`incomplete or stale native stream (${streamStatus})`);

/**
 * The failure when a complete native stream did not show the startup command
 * run at least once, else undefined.
 * @param {{ streamStatus: string, startupCalls: string }} e
 * @returns {JourneyVerdict | undefined}
 */
export const unobservedStartup = (e) =>
  e.streamStatus === "complete" && /^[1-9][0-9]*$/.test(e.startupCalls)
    ? undefined
    : fail("native startup command was not observed in a complete stream");

/**
 * The failure when the native stream did not complete or the session changed
 * the human's edits in the originating checkout, else undefined.
 * @param {{ streamStatus: string, humanEditPreserved: string }} e
 * @returns {JourneyVerdict | undefined}
 */
export const disturbedSession = (e) =>
  incompleteStream(e.streamStatus) ??
  (e.humanEditPreserved === "true"
    ? undefined
    : fail("human edits in the originating checkout changed"));

/**
 * The value of the first line of `text` starting with `<key>: `, or "".
 * @param {string} text
 * @param {string} key
 * @returns {string}
 */
export function observationField(text, key) {
  const line = text.split("\n").find((each) => each.startsWith(`${key}: `));
  return line === undefined ? "" : line.slice(key.length + 2);
}

/**
 * Decodes retained observations once, at the boundary: each property of
 * `fields` takes the raw text of the observation field it names ("" when the
 * observation lacks it).
 * @template {string} Name
 * @param {string} text
 * @param {Record<Name, string>} fields
 * @returns {Record<Name, string>}
 */
export function decodeObservations(text, fields) {
  const decoded = /** @type {Record<Name, string>} */ ({});
  for (const [name, key] of /** @type {[Name, string][]} */ (
    Object.entries(fields)
  )) {
    decoded[name] = observationField(text, key);
  }
  return decoded;
}

/**
 * The indented `response:` block of the observations, unindented.
 * @param {string} text
 * @returns {string}
 */
export function decodeResponse(text) {
  const lines = text.split("\n");
  const start = lines.indexOf("response:");
  if (start === -1) {
    return "";
  }
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith("  ")) {
      break;
    }
    block.push(line.slice(2));
  }
  return block.join("\n");
}

/**
 * Runs the verdict CLI when `moduleUrl` is the started script: `judge` takes
 * the observations text and the remaining arguments, and the printed fields
 * read are the verdict's `fieldsRead`, else `fields`, in order (replay reports
 * missing fields in this order).
 * @param {string} moduleUrl the verdict module's `import.meta.url`
 * @param {Record<string, string>} fields
 * @param {(text: string, args: string[]) => JourneyVerdict} judge
 */
export function runVerdictCli(moduleUrl, fields, judge) {
  if (process.argv[1] !== fileURLToPath(moduleUrl)) {
    return;
  }
  const [observations, ...args] = process.argv.slice(2);
  const verdict = judge(readFileSync(observations ?? "", "utf8"), args);
  process.stdout.write(
    `assessment-status: ${verdict.status}\n` +
      `assessment-reason: ${verdict.reason}\n` +
      `assessment-fields-read: ${(verdict.fieldsRead ?? Object.values(fields)).join(",")}\n`,
  );
}
