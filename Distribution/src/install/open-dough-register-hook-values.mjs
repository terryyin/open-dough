// JSON values and named refusals shared by hook registration policy.

/** @param {unknown} a @param {unknown} b @returns {boolean} */
export function jsonValuesEqual(a, b) {
  if (Object.is(a, b)) {
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => jsonValuesEqual(value, b[index]))
    );
  }
  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return (
    aKeys.length === bKeys.length &&
    aKeys.every(
      (key) => Object.hasOwn(b, key) && jsonValuesEqual(a[key], b[key]),
    )
  );
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @param {unknown[]} entries */
export function cloneEntries(entries) {
  return entries.map((item) => structuredClone(item));
}

/** @typedef {{outcome: "refused", code: string, message: string}} Refusal */
/** @param {string} code @param {string} message @returns {Refusal} */
export function refusal(code, message) {
  return { outcome: "refused", code, message };
}
