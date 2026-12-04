import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  beginNativeSession,
  readSessionEvidence,
  recordAcceptedIncrement,
} from "../../../src/skills/dough-execute-plan/scripts/execution-session-evidence.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";

const product = new URL(
  "../../../src/skills/dough-execute-plan/scripts/execution-session-evidence.mjs",
  import.meta.url,
).href;

function evidenceWriter(t, cwd, record, program) {
  const child = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import fs from "node:fs";
       import { syncBuiltinESMExports } from "node:module";
       const record = JSON.parse(process.argv[1]);
       const product = ${JSON.stringify(product)};
       ${program}`,
      JSON.stringify(record),
    ],
    { cwd, stdio: ["pipe", "ignore", "inherit", "ipc"] },
  );
  const completed = once(child, "close");
  t.after(() => {
    if (child.exitCode === null) child.kill();
  });
  return {
    ready: Promise.race([
      once(child, "message").then(([message]) => message),
      completed.then(() => "exited"),
    ]),
    release: () => child.stdin.end(),
    completed,
  };
}

// Pause the close after it has read the old evidence and prepared its write.
const pausedClose = `
  const rename = fs.renameSync;
  fs.renameSync = (draft, file) => {
    if (file.endsWith("/open-dough/session-record")) {
      process.send("ready to replace");
      fs.readFileSync(0);
    }
    return rename(draft, file);
  };
  syncBuiltinESMExports();
  const { closeNativeSession } = await import(product);
  closeNativeSession(process.cwd(), record);
`;

// On the fixed path acceptance tries to write and waits. On the old path it
// can write while the close is still paused. Either outcome releases the close.
const accepting = `
  const mkdir = fs.mkdirSync;
  fs.mkdirSync = (path, ...options) => {
    try {
      return mkdir(path, ...options);
    } catch (error) {
      if (error.code === "EEXIST" && String(path).endsWith("/session-record.lock"))
        process.send("waiting to write");
      throw error;
    }
  };
  syncBuiltinESMExports();
  const { recordAcceptedIncrement } = await import(product);
  recordAcceptedIncrement(process.cwd(), record);
`;

test("a close overlapping a later launch's acceptance preserves the later open evidence", async (t) => {
  const { integration, cleanup } = await materializeRepository(
    makeMe.aRepository.please(),
  );
  t.after(cleanup);
  const earlier = beginNativeSession(integration, { story: "earlier story" });
  const later = makeMe.aSessionRecord.forStory("later story").please();
  const close = evidenceWriter(
    t,
    integration,
    {
      sessionId: earlier.sessionId,
      closedAt: "2026-12-04T00:00:00.000Z",
    },
    pausedClose,
  );
  assert.equal(await close.ready, "ready to replace");

  const acceptance = evidenceWriter(
    t,
    integration,
    {
      ...later.ranges[0],
      reference: later.sessionId,
      story: later.story,
    },
    accepting,
  );
  await acceptance.ready;
  close.release();
  assert.equal((await close.completed)[0], 0);
  assert.equal((await acceptance.completed)[0], 0);
  assert.deepEqual(readSessionEvidence(integration), {
    sessionId: later.sessionId,
    workflow: earlier.workflow,
    story: later.story,
    ranges: later.ranges,
  });
});

test("an abandoned evidence lock leaves the stored evidence available to the next writer", async (t) => {
  const { integration, cleanup } = await materializeRepository(
    makeMe.aRepository.please(),
  );
  t.after(cleanup);
  const session = beginNativeSession(integration);
  const lock = join(integration, ".git/open-dough/session-record.lock");
  mkdirSync(lock);
  utimesSync(lock, 0, 0);

  const [range] = makeMe.aSessionRecord.please().ranges;
  recordAcceptedIncrement(integration, range);
  assert.deepEqual(readSessionEvidence(integration), {
    ...session,
    ranges: [range],
  });
  assert.equal(existsSync(lock), false);
});
