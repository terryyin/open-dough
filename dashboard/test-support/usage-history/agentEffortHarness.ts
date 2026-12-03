// Shared Cursor transcript fixture and the byte snapshot for read-only proof.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CursorTranscriptBuilder } from "../../../Distribution/tests/support/cursorTranscriptTestData.mjs";

export function writeCursorTranscript(
  file: string,
  rows: ReturnType<CursorTranscriptBuilder["please"]>,
) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`);
}
export const bytes = (home: string) =>
  Object.fromEntries(
    readdirSync(home, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = path.join(entry.parentPath, entry.name);
        return [file, readFileSync(file, "utf8")];
      }),
  );
