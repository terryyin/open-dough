// A Distribution journey a Bash script drives from the repository root. The
// script reports what it observed as `field: value` lines; the run attaches
// that report to the test so a failure shows every observation.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { test } from "./pageTest.ts";
import { repoRoot } from "./repositoryRoot.ts";

const exec = promisify(execFile);

export async function runReportedJourney(
  script: string,
  args: string[],
  attachment: string,
) {
  const { stdout } = await exec("bash", [script, ...args], { cwd: repoRoot });
  await test.info().attach(attachment, {
    body: stdout,
    contentType: "text/plain",
  });
  return stdout;
}

export function reportedValues(report: string, field: string) {
  return report
    .split("\n")
    .filter((line) => line.startsWith(`${field}: `))
    .map((line) => line.slice(field.length + 2));
}
