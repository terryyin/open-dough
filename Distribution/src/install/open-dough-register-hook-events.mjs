// Native hook-event merge policy: preserve unrelated handlers and refuse
// modified, duplicate or unsupported managed entries.

import {
  jsonValuesEqual,
  isPlainObject,
  cloneEntries,
  refusal,
} from "./open-dough-register-hook-values.mjs";

/** @typedef {import("./open-dough-register-hook-values.mjs").Refusal} Refusal */
/** @typedef {{entries: unknown[]}} MergedEvent */

/** @param {string} relativePath @param {string} managedCommand */
function duplicateManagedCommandConflict(relativePath, managedCommand) {
  return refusal(
    "conflicting-managed-hooks",
    `conflicting-managed-hooks: ${relativePath} has duplicate Open Dough handlers for command ${managedCommand}.`,
  );
}

/**
 * @param {unknown} existingEntries
 * @param {string} relativePath
 * @returns {Refusal | {missing: true} | MergedEvent}
 */
function eventArrayOrConflict(existingEntries, relativePath) {
  if (existingEntries === undefined) {
    return { missing: true };
  }
  if (!Array.isArray(existingEntries)) {
    return refusal(
      "unsupported-existing-hooks",
      `unsupported-existing-hooks: ${relativePath} has a non-array hooks event that cannot be merged safely.`,
    );
  }
  return { entries: existingEntries };
}

/** @param {unknown[]} existingEntries @param {unknown} managedEntry @param {boolean} foundExact @returns {MergedEvent} */
function finishManagedEvent(existingEntries, managedEntry, foundExact) {
  if (foundExact) {
    return { entries: cloneEntries(existingEntries) };
  }
  return {
    entries: [...cloneEntries(existingEntries), structuredClone(managedEntry)],
  };
}

// Delimiters a host may place immediately after the exact known command while
// still invoking it: whitespace and shell command separators. A suffix that
// starts with any other character (for example a hyphen continuing a longer,
// genuinely different script name) is an unrelated command, not a variant.
const KNOWN_COMMAND_BOUNDARY_DELIMITERS = new Set([
  " ",
  "\t",
  "\n",
  ";",
  "&",
  "|",
]);

/** @param {string} existingCommand @param {string} managedCommand */
function isManagedCommandOrArgumentVariant(existingCommand, managedCommand) {
  if (existingCommand === managedCommand) {
    return true;
  }
  if (!existingCommand.startsWith(managedCommand)) {
    return false;
  }
  return KNOWN_COMMAND_BOUNDARY_DELIMITERS.has(
    existingCommand[managedCommand.length],
  );
}

/** @param {unknown} value @returns {value is Record<string, unknown> & {command: string}} */
function hasCommand(value) {
  return isPlainObject(value) && typeof value.command === "string";
}

/**
 * @param {Record<string, unknown> & {command: string}} existing
 * @param {string} managedCommand
 * @param {unknown} managedExact
 * @param {string} relativePath
 */
function classifyManagedCommand(
  existing,
  managedCommand,
  managedExact,
  relativePath,
) {
  if (!isManagedCommandOrArgumentVariant(existing.command, managedCommand)) {
    return "continue";
  }
  if (jsonValuesEqual(existing, managedExact)) {
    return "exact";
  }
  return refusal(
    "conflicting-managed-hooks",
    `conflicting-managed-hooks: ${relativePath} has a modified Open Dough handler for command ${managedCommand}.`,
  );
}

/**
 * @param {unknown} existingHandlers
 * @param {{command: string}} managedEntry
 * @param {string} relativePath
 * @returns {Refusal | MergedEvent}
 */
export function mergeCursorEvent(existingHandlers, managedEntry, relativePath) {
  const managedCommand = managedEntry.command;
  const event = eventArrayOrConflict(existingHandlers, relativePath);
  if ("outcome" in event) {
    return event;
  }
  if ("missing" in event) {
    return { entries: [structuredClone(managedEntry)] };
  }
  let foundExact = false;
  for (const handler of event.entries) {
    if (!hasCommand(handler)) {
      return refusal(
        "unsupported-existing-hooks",
        `unsupported-existing-hooks: ${relativePath} has an unsupported Cursor handler shape.`,
      );
    }
    const match = classifyManagedCommand(
      handler,
      managedCommand,
      managedEntry,
      relativePath,
    );
    if (match === "continue") {
      continue;
    }
    if (match === "exact") {
      if (foundExact) {
        return duplicateManagedCommandConflict(relativePath, managedCommand);
      }
      foundExact = true;
      continue;
    }
    return match;
  }
  return finishManagedEvent(event.entries, managedEntry, foundExact);
}

/**
 * @param {unknown} existingWrappers
 * @param {unknown} managedWrapper
 * @param {string} relativePath
 * @returns {Refusal | MergedEvent}
 */
export function mergeClaudeEvent(
  existingWrappers,
  managedWrapper,
  relativePath,
) {
  if (
    !isPlainObject(managedWrapper) ||
    !Array.isArray(managedWrapper.hooks) ||
    managedWrapper.hooks.length !== 1
  ) {
    throw new Error(
      `Authoritative Claude fragment entry for ${relativePath} is not a single nested command wrapper.`,
    );
  }
  const managedHook = managedWrapper.hooks[0];
  const managedCommand = managedHook.command;
  if (typeof managedCommand !== "string") {
    throw new Error(
      `Authoritative Claude fragment is missing a managed command for ${relativePath}.`,
    );
  }
  const event = eventArrayOrConflict(existingWrappers, relativePath);
  if ("outcome" in event) {
    return event;
  }
  if ("missing" in event) {
    return { entries: [structuredClone(managedWrapper)] };
  }
  let foundExact = false;
  for (const wrapper of event.entries) {
    if (!isPlainObject(wrapper)) {
      return refusal(
        "unsupported-existing-hooks",
        `unsupported-existing-hooks: ${relativePath} has an unsupported Claude matcher wrapper shape.`,
      );
    }
    if (wrapper.command !== undefined && wrapper.hooks === undefined) {
      return refusal(
        "unsupported-existing-hooks",
        `unsupported-existing-hooks: ${relativePath} has an ambiguous Claude wrapper that mixes command handlers outside the known nested shape.`,
      );
    }
    if (!Array.isArray(wrapper.hooks)) {
      return refusal(
        "unsupported-existing-hooks",
        `unsupported-existing-hooks: ${relativePath} has a Claude matcher without a hooks array.`,
      );
    }
    for (const hook of wrapper.hooks) {
      if (!hasCommand(hook)) {
        return refusal(
          "unsupported-existing-hooks",
          `unsupported-existing-hooks: ${relativePath} has an unsupported nested Claude hook shape.`,
        );
      }
      const match = classifyManagedCommand(
        hook,
        managedCommand,
        managedHook,
        relativePath,
      );
      if (match === "continue") {
        continue;
      }
      if (match === "exact") {
        if (!jsonValuesEqual(wrapper, managedWrapper)) {
          return refusal(
            "conflicting-managed-hooks",
            `conflicting-managed-hooks: ${relativePath} changes the matcher scope or wrapper shape for command ${managedCommand}.`,
          );
        }
        if (foundExact) {
          return duplicateManagedCommandConflict(relativePath, managedCommand);
        }
        foundExact = true;
        continue;
      }
      return match;
    }
  }
  return finishManagedEvent(event.entries, managedWrapper, foundExact);
}
