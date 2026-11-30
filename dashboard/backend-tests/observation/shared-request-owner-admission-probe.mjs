// Observe when the detached owner begins waiting for each test read.
import childProcess from "node:child_process";
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { AdmittedCalls } from "../../../Distribution/src/skills/dough-execute-plan/scripts/github-request-calls.mjs";
import { parseRequest } from "../../test-support/support/ghRequest.ts";
import { withRestoredEnv } from "../../test-support/support/testEnv.ts";

const probeVariable = "DOUGH_TEST_OWNER_ADMISSIONS";
const owner = "github-request-owner.mjs";

function ownerAdmissionEnvironment(log, shas) {
  writeFileSync(log, "");
  return {
    [probeVariable]: JSON.stringify({ log, shas }),
    NODE_OPTIONS: [
      process.env["NODE_OPTIONS"],
      `--import=${JSON.stringify(import.meta.url)}`,
    ]
      .filter(Boolean)
      .join(" "),
  };
}

function ownerAdmissions(log, sha) {
  return readFileSync(log, "utf8")
    .split("\n")
    .filter((line) => line === sha).length;
}

function observeAdmissions({ log, shas }) {
  const request = AdmittedCalls.prototype.request;
  AdmittedCalls.prototype.request = function (args, signal, bounds) {
    const pending = request.call(this, args, signal, bounds);
    // For a fixed read, request registers the waiter before returning.
    const read = parseRequest(args);
    if (read.kind === "commit" && shas.includes(read.sha) && !signal.aborted) {
      appendFileSync(log, `${read.sha}\n`);
    }
    return pending;
  };
}

function forwardProbeToOwner() {
  const spawn = childProcess.spawn;
  childProcess.spawn = function (command, args, options) {
    if (
      command === process.execPath &&
      Array.isArray(args) &&
      args.some((arg) => basename(arg) === owner)
    ) {
      // The detached owner starts without the dashboard's NODE_OPTIONS.
      return spawn.call(
        this,
        command,
        ["--import", import.meta.url, ...args],
        options,
      );
    }
    return spawn.apply(this, arguments);
  };
  syncBuiltinESMExports();
  return () => {
    childProcess.spawn = spawn;
    syncBuiltinESMExports();
  };
}

export function trackOwnerAdmissions(allocations) {
  const directory = mkdtempSync(join(tmpdir(), "dough-owner-admissions-"));
  const log = join(directory, "admissions.txt");
  const restoreEnv = withRestoredEnv(
    ownerAdmissionEnvironment(
      log,
      allocations.map(({ sha }) => sha),
    ),
  );
  const restoreSpawn = forwardProbeToOwner();
  return {
    count: (sha) => ownerAdmissions(log, sha),
    close: () => {
      restoreSpawn();
      restoreEnv();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

const probe = process.env[probeVariable];
if (probe !== undefined) {
  if (basename(process.argv[1] ?? "") === owner)
    observeAdmissions(JSON.parse(probe));
  else forwardProbeToOwner();
}
