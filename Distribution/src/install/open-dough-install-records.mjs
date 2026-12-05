// @ts-check
import { spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  existsSync,
  ftruncateSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

/** @param {string} destination @param {"SOURCE" | "VERSION"} name
 * @param {string} value @param {string[]} diagnostics
 */
function openRecord(destination, name, value, diagnostics) {
  const path = join(destination, name);
  const existed = existsSync(path);
  let previous;
  if (existed) {
    try {
      previous = readFileSync(path);
    } catch {
      if (name === "SOURCE") {
        // Preserve the native backup diagnostic for a write-only SOURCE.
        const backup = spawnSync("cp", ["--", path, "/dev/null"], {
          encoding: "utf8",
        });
        if (backup.stderr) diagnostics.push(backup.stderr);
      }
    }
  }
  const fd = openSync(path, constants.O_WRONLY | constants.O_CREAT);
  return { path, fd, value, previous, existed, started: false };
}

/** Open both records before replacing either one's bytes.
 * @param {string} destination @param {string} source @param {string} version @param {string[]} diagnostics
 */
export function certifyRecords(destination, source, version, diagnostics) {
  /** @type {ReturnType<typeof openRecord>[]} */
  const records = [];
  /** @type {unknown[]} */
  const failures = [];
  try {
    records.push(openRecord(destination, "SOURCE", source, diagnostics));
    records.push(openRecord(destination, "VERSION", version, diagnostics));
    for (const record of records) {
      record.started = true;
      ftruncateSync(record.fd);
      writeFileSync(record.fd, `${record.value}\n`);
    }
  } catch (error) {
    failures.push(error);
  }

  // A close can also report a write failure. Close every open file before
  // restoring the records, even if one of the closes fails.
  for (const { fd } of records) {
    try {
      closeSync(fd);
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length === 0) return;

  for (const record of records) {
    try {
      if (!record.existed) unlinkSync(record.path);
      else if (record.started && record.previous)
        writeFileSync(record.path, record.previous);
    } catch (error) {
      failures.push(error);
    }
  }
  throw new Error(
    failures
      .map((error) => (error instanceof Error ? error.message : String(error)))
      .join("\n"),
  );
}
