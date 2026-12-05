// Host-hook merge policy for Open Dough CI registration.
// Identifies managed entries by native event and the known fragment command,
// including locally argument-extended variants that require conflict review.
// Removes unchanged retired managed entries before merging current fragments.
// Preserves unrelated handlers and matcher siblings; refuses named conflicts.

import {
  jsonValuesEqual,
  isPlainObject,
  refusal,
  cloneEntries,
} from "./open-dough-register-hook-values.mjs";
import {
  mergeCursorEvent,
  mergeClaudeEvent,
} from "./open-dough-register-hook-events.mjs";

/** @typedef {import("./open-dough-register-hooks-fragments.mjs").Host["id"]} HostId */
/** @typedef {import("./open-dough-register-hooks-fragments.mjs").FragmentDocument} FragmentDocument */
/** @typedef {import("./open-dough-register-hook-values.mjs").Refusal} Refusal */

/** @param {Record<string, unknown>} hooks @param {Record<string, unknown[]>} retiredEntries */
function withoutRetiredEntries(hooks, retiredEntries) {
  const remaining = { ...hooks };
  for (const [event, retired] of Object.entries(retiredEntries)) {
    if (!Array.isArray(remaining[event])) {
      continue;
    }
    const kept = remaining[event].filter(
      (entry) => !retired.some((former) => jsonValuesEqual(entry, former)),
    );
    if (kept.length === 0) {
      delete remaining[event];
    } else {
      remaining[event] = kept;
    }
  }
  return remaining;
}

/**
 * @param {unknown} existingHooks
 * @param {Record<string, unknown>} fragmentHooks
 * @param {Record<string, unknown[]>} retiredEntries
 * @param {HostId} hostId
 * @param {string} relativePath
 * @returns {Refusal | {hooks: Record<string, unknown>}}
 */
function mergeHooksMap(
  existingHooks,
  fragmentHooks,
  retiredEntries,
  hostId,
  relativePath,
) {
  if (existingHooks !== undefined) {
    if (!isPlainObject(existingHooks)) {
      return refusal(
        "unsupported-existing-hooks",
        `unsupported-existing-hooks: ${relativePath} hooks value is not a JSON object.`,
      );
    }
  }
  const result = withoutRetiredEntries(
    Object.fromEntries(
      Object.entries(existingHooks ?? {}).map(([event, value]) => [
        event,
        Array.isArray(value) ? cloneEntries(value) : structuredClone(value),
      ]),
    ),
    retiredEntries,
  );

  for (const [event, fragmentEntries] of Object.entries(fragmentHooks)) {
    if (!Array.isArray(fragmentEntries) || fragmentEntries.length === 0) {
      throw new Error(
        `Authoritative fragment for ${relativePath} must declare entries for ${event}.`,
      );
    }
    for (const managedEntry of fragmentEntries) {
      const merged =
        hostId === "cursor"
          ? mergeCursorEvent(result[event], managedEntry, relativePath)
          : mergeClaudeEvent(result[event], managedEntry, relativePath);
      if ("outcome" in merged) {
        return merged;
      }
      result[event] = merged.entries;
    }
  }
  return { hooks: result };
}

/**
 * @param {unknown} existingDoc
 * @param {FragmentDocument} fragment
 * @param {HostId} hostId
 * @param {string} relativePath
 * @param {Record<string, unknown[]>} retiredEntries
 * @returns {Refusal | {nextDoc: Record<string, unknown>, changed: boolean}}
 */
export function mergeDocument(
  existingDoc,
  fragment,
  hostId,
  relativePath,
  retiredEntries = {},
) {
  if (
    existingDoc !== null &&
    existingDoc !== undefined &&
    !isPlainObject(existingDoc)
  ) {
    return refusal(
      "unsupported-existing-hooks",
      `unsupported-existing-hooks: ${relativePath} is not a JSON object.`,
    );
  }
  const base = isPlainObject(existingDoc) ? structuredClone(existingDoc) : {};
  const mergedHooks = mergeHooksMap(
    base.hooks,
    fragment.hooks,
    retiredEntries,
    hostId,
    relativePath,
  );
  if ("outcome" in mergedHooks) {
    return mergedHooks;
  }
  base.hooks = mergedHooks.hooks;
  if (
    hostId === "cursor" &&
    fragment.version !== undefined &&
    base.version === undefined
  ) {
    base.version = fragment.version;
  }
  return { nextDoc: base, changed: !jsonValuesEqual(existingDoc, base) };
}
