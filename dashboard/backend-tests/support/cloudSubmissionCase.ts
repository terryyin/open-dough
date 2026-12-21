// A machine whose cloud launch runs through the real host adapter and
// real Git, with a controlled client submitting it. The machine's
// temporary directory is its own, so what a launch leaves there is visible.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { onTestFinished, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { settleAttempt } from "../../server/launchAttemptSettlement.ts";
import { launchHost } from "../../server/launchHosts.ts";
import { attemptRun } from "../../server/launchRun.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { StartProgress } from "../../server/startProgress.ts";
import { appendedFileRecords } from "../../test-support/support/appendedRecords.ts";
import {
  queuedIdentity,
  queuedTitle,
  startOrigin,
} from "../../test-support/support/startOrigin.ts";

// What the client does once it has recorded its submission.
const clients = {
  completes: `event({type:"turn.started"}); event({type:"turn.completed"});`,
  refuses: `event({type:"error", message:"Cloud turn refused"}); process.exitCode = 1;`,
  // Never confirms, and ends the launch wait itself.
  "never confirms": `fs.writeFileSync(process.env.DOUGH_TEST_LAUNCH_WAIT_END_FILE, ""); stay();`,
  "stays connected": `event({type:"turn.started"}); stay();`,
  "ignores its stop": `process.on("SIGTERM", () => {}); event({type:"turn.started"}); stay();`,
  "leaves a folder it cannot clear": `fs.mkdirSync("locked"); fs.writeFileSync("locked/file", "");
fs.chmodSync("locked", 0o500); event({type:"turn.started"});`,
} as const;
export type CloudClient = keyof typeof clients;

export const source = makeMe.aPublishedSource.openDough.please();

export async function cloudSubmissionCase(
  repository = queuedReadyRepository().please(),
  host: "claude" | "codex" = "codex",
) {
  const origin = await startOrigin(repository, { host });
  const inMachine = (name: string) => path.join(origin.machine, name);
  const bin = inMachine("cloud-bin");
  const temporary = inMachine("tmp");
  const submitted = inMachine("submitted");
  const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  mkdirSync(bin);
  mkdirSync(temporary);
  symlinkSync(process.execPath, path.join(bin, "node"));
  onTestFinished(() => {
    vi.unstubAllEnvs();
    origin.cleanup();
  });
  // Only this machine's own `codex` can ever be found.
  vi.stubEnv("PATH", [bin, "/usr/bin", "/bin"].join(path.delimiter));
  vi.stubEnv("HOME", inMachine("home"));
  vi.stubEnv("TMPDIR", temporary);
  vi.stubEnv("DOUGH_TEST_LAUNCH_WAIT_END_FILE", inMachine("end-wait"));
  onTestFinished(mountProjectConfiguration("production"));
  const executable = (name: string, text: string) => {
    writeFileSync(path.join(bin, name), text);
    chmodSync(path.join(bin, name), 0o755);
  };
  const pin = origin.revision("base");
  return {
    origin,
    pin,
    temporary,
    home: inMachine("home"),
    inMachine,
    executable,
    installClient(client: CloudClient) {
      executable(
        "codex",
        `#!/usr/bin/env node
const fs = require("node:fs");
const event = (value) => console.log(JSON.stringify(value));
const stay = () => setInterval(() => {}, 1000);
fs.appendFileSync(${JSON.stringify(submitted)}, JSON.stringify({cwd:process.cwd()}) + "\\n");
event({type:"thread.started", thread_id:"aaaa1111-2222-4777-8666-000000112233"});
${clients[client]}
`,
      );
    },
    // Runs `script` in the checkout being built, after Git ran `command`.
    afterGit(command: string, script: string) {
      executable(
        "git",
        `#!/bin/sh
'${realGit}' "$@" || exit $?
case " $* " in *" ${command} "*) ${script} ;; esac
`,
      );
    },
    submissions: () => appendedFileRecords<{ cwd: string }>(submitted),
    // What any launch has in the machine's temporary directory now.
    checkouts: () => readdirSync(temporary),
    // Starts Story A's cloud refinement on the pin; `close` is what a closing
    // dashboard does to the launches it runs.
    start() {
      const attempt = makeMe.anAcceptedAttempt
        .requesting(
          makeMe.aLaunchRequest
            .refining({
              identity: queuedIdentity,
              title: queuedTitle,
              host,
            })
            .inTheCloudAt(pin)
            .please(),
        )
        .please();
      const owned = new OwnedAttempts();
      const own = owned.own(attempt.request, attempt);
      const settled = settleAttempt(owned, own, (current, notes) =>
        attemptRun(source, current, {
          notes,
          progress: new StartProgress(),
          doneMarks: { reported: () => undefined },
          native: launchHost,
        }),
      ).then(() => own.attempt.outcome);
      return {
        settled,
        close: () => {
          owned.close();
        },
      };
    },
  };
}
