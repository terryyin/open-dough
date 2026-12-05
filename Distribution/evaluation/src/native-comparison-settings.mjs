// @ts-check
// The requested and observed settings compared across native comparison arms.
// Account-bearing workspace paths stay in the raw record, outside this view.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @param {string} model @param {string} effort */
export const expectedSettings = (model, effort) =>
  `model=${model} effort=${effort} sandbox=danger-full-access approval=never`;

/** @param {string} record */
export function appliedSettings(record) {
  const settings = record
    .split("\n")
    .flatMap(
      (line) =>
        /^codex-turn-settings: \d+x (.+?) cwd=/.exec(line)?.slice(1) ?? [],
    );
  return [...new Set(settings)].sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const record = process.argv[2];
  if (!record) throw new Error("a retained record is required");
  const settings = appliedSettings(readFileSync(record, "utf8"));
  if (settings.length) process.stdout.write(`${settings.join("\n")}\n`);
}
