// @ts-check
// The retained wire readers match the field/value semantics of native-observation.sh.

/** @param {string} text */
export function observationReader(text) {
  const rows = text.split("\n");
  /** @param {string} key */
  const field = (key) =>
    rows
      .filter((row) => row.startsWith(`${key}:`))
      .map((row) => row.split(/[ \t]+/)[1] ?? "")
      .join("\n")
      .replace(/\n+$/, "");
  /** @param {string} key */
  const value = (key) =>
    rows.find((row) => row.startsWith(`${key}: `))?.slice(key.length + 2) ?? "";
  return { rows, field, value };
}
