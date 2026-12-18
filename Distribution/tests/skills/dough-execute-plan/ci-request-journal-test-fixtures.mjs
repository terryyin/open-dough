import { existsSync, readFileSync } from "node:fs";

// A poll can see an append before its bytes or final newline arrive.
export function readRequestJournal(path) {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .slice(0, -1)
    .map((line) => JSON.parse(line));
}
