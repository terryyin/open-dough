import { writeFileSync } from "node:fs";
import path from "node:path";
import { formatTimes } from "../../../scripts/spec-times-format.mjs";
import { groupProof } from "./groupProof.mjs";

function writeTimes(destination, tests, dashboard) {
  const times = new Map();
  for (const test of tests) {
    if (test.attempts.length === 0) continue;
    const label = path
      .relative(dashboard, test.location.file)
      .split(path.sep)
      .join("/");
    const seconds = test.attempts.reduce(
      (total, attempt) => total + attempt.durationMs / 1000,
      0,
    );
    times.set(label, (times.get(label) ?? 0) + seconds);
  }
  writeFileSync(
    destination,
    formatTimes(times)
      .map((line) => `${line}\n`)
      .join(""),
  );
}

export function finishGroupRun({
  vitestRun,
  engine,
  run,
  destination,
  times,
  proofSetting,
}) {
  const finishedAt = new Date().toISOString();
  const result = groupProof({ vitestRun, engine, run, finishedAt });
  const { record } = result;
  if (run.listing && record.phase === "completed") {
    record.phase = "listed";
    delete record.terminal;
    for (const test of record.tests)
      for (const execution of test.executions) delete execution.outcome;
  }
  if (destination) {
    if (!path.isAbsolute(destination))
      throw new Error(`${proofSetting} needs an absolute unused file path.`);
    writeFileSync(destination, `${JSON.stringify(record)}\n`, { flag: "wx" });
  }
  if (times && !run.listing) writeTimes(times, record.tests, run.rootDir);
  for (const message of result.diagnostics) console.error(message);
  return result.status;
}
