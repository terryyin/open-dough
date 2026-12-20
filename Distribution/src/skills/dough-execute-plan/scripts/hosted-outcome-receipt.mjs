// The published format shared by hosted workflows and their outcome readers.
import { hasSessionStory, isSessionId } from "./session-record.mjs";

export const hostedOutcomeBranch = "open-dough/hosted-outcomes";
export const hostedOutcomeRef = `refs/heads/${hostedOutcomeBranch}`;
export const hostedOutcomeMarkerPath = ".open-dough-hosted-outcomes.json";
const version = 1;

/**
 * @typedef {{
 *   version: 1,
 *   project: string,
 *   story: string,
 *   workflow: "refinement" | "execution",
 *   launch: string,
 *   outcome: "succeeded" | "failed",
 *   observedAt: string
 * }} HostedOutcomeReceipt
 */

const fields = new Set([
  "version",
  "project",
  "story",
  "workflow",
  "launch",
  "outcome",
  "observedAt",
]);

/** @param {string} project */
export function hostedOutcomeMarker(project) {
  return `${JSON.stringify({ version, project })}\n`;
}

function isLaunchReference(value) {
  return isSessionId(value) && value === value.toLowerCase();
}

/** @param {string} launch */
export function hostedOutcomeReceiptPath(launch) {
  if (!isLaunchReference(launch))
    throw new Error("The hosted launch reference must be a canonical UUID.");
  return `receipts/${launch}.json`;
}

function isTimestamp(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)
  )
    return false;
  const when = new Date(value);
  return (
    Number.isFinite(when.getTime()) &&
    when.toISOString() ===
      (value.length === 20 ? value.replace("Z", ".000Z") : value)
  );
}

/** @param {unknown} value @returns {HostedOutcomeReceipt | undefined} */
export function parseHostedOutcomeReceipt(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return;
  const record = /** @type {HostedOutcomeReceipt} */ (value);
  const keys = Object.keys(record);
  if (
    keys.length === fields.size &&
    keys.every((key) => fields.has(key)) &&
    record.version === version &&
    typeof record.project === "string" &&
    /^[a-z0-9][a-z0-9-]*\/(?!\.{1,2}$)[a-z0-9._-]+$/.test(record.project) &&
    hasSessionStory(record.story) &&
    record.story === record.story.trim() &&
    (record.workflow === "refinement" || record.workflow === "execution") &&
    isLaunchReference(record.launch) &&
    (record.outcome === "succeeded" || record.outcome === "failed") &&
    isTimestamp(record.observedAt)
  )
    return record;
}
