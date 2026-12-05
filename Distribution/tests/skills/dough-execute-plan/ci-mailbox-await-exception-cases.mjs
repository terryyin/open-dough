import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { awaitRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-await.mjs";
import {
  launchAwait,
  parseReceipt,
  register,
} from "./ci-mailbox-await-test-fixtures.mjs";
import { publishMailboxEvent } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import { registerPushedRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { publishJson } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-json-file.mjs";
import { publishRevisionRecord } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import {
  setupProcessMailbox,
  sha,
} from "./ci-mailbox-process-test-fixtures.mjs";

// Only SIGTERM cancelling the installed wait needs the real CLI; every other
// bounded outcome is decided by `awaitRevision` reading the mailbox.
test("missing registration, incomplete coverage, unavailable observation, and explicit wait cancellation stay distinct", async (t) => {
  await t.test("missing registration", async (t) => {
    const { directory, storage } = observerMailbox(t);
    const result = await awaitRevision(directory, sha, { storage });
    assert.equal(result.unresolvedReason, "missing_registration");
  });

  await t.test("terminal incomplete coverage", async (t) => {
    // The reader consumes a published terminal record without integrated
    // evidence. Cancellation -> incomplete is observed in revision coverage.
    const { directory, storage } = pendingMailbox(t);
    publishRevisionRecord(
      directory,
      makeMe.aRevisionCoverage.with({ sha, state: "incomplete" }).please(),
    );
    const result = await awaitRevision(directory, sha, { storage });
    assert.equal(result.unresolvedReason, "incomplete");
    assert.equal(result.effectiveEvidence.revision.state, "incomplete");
  });

  await t.test("monitor unavailable event", async (t) => {
    const { directory, storage } = pendingMailbox(t);
    publishMailboxEvent(directory, {
      type: "CI_MONITOR_UNAVAILABLE",
      repo: "owner/repo",
      branch: "main",
      reason: "provider unavailable",
      cause: "observation_error",
    });
    const result = await awaitRevision(directory, sha, {
      storage,
      workerLiveness: () => "alive",
    });
    assert.equal(result.unresolvedReason, "observation_unavailable");
    assert.equal(result.detail, "monitor_unavailable");
    assert.equal(result.cause, "observation_error");
  });

  await t.test("wait cancellation", async (t) => {
    const fixture = await setupProcessMailbox(t);
    await register(fixture.env, fixture.mailbox);
    const waiting = launchAwait(fixture.teardown, fixture.env, fixture.mailbox);
    await waiting.waitForCancellationReady();
    waiting.child.kill("SIGTERM");
    const completed = await waiting.completed;
    const result = parseReceipt(completed.stdout);
    assert.equal(completed.code, 0, completed.stderr);
    assert.equal(result.unresolvedReason, "wait_cancelled");
    assert.equal(existsSync(join(fixture.mailbox, "stop")), false);
    assert.equal(existsSync(join(fixture.mailbox, "result.json")), false);
  });
});

test("a discovery advisory is nonterminal, while stopped observation returns its own bounded outcome", async (t) => {
  const { directory, storage } = pendingMailbox(t);
  publishMailboxEvent(directory, {
    type: "CI_DISCOVERY_DELAYED",
    repo: "owner/repo",
    branch: "main",
    revisions: [sha],
  });
  // Observation stops during the second recheck pause: the wait read the
  // advisory twice without ending.
  let rechecks = 0;
  const result = await awaitRevision(directory, sha, {
    storage,
    workerLiveness: () => "alive",
    sleep: async () => {
      rechecks += 1;
      if (rechecks === 2)
        publishJson(directory, "result.json", { status: "stopped" });
    },
  });
  assert.equal(rechecks, 2);
  assert.equal(result.unresolvedReason, "observation_cancelled");
});

function observerMailbox(t) {
  const storage = mkdtempSync(join(tmpdir(), "ci-await-bounded-"));
  t.after(() => rmSync(storage, { recursive: true, force: true }));
  const directory = createMailbox(
    {
      mode: "execution",
      repo: "owner/repo",
      branch: "main",
      maxDurationMs: 60_000,
    },
    { storage },
  );
  return { directory, storage };
}

function pendingMailbox(t) {
  const mailbox = observerMailbox(t);
  registerPushedRevision(mailbox.directory, sha);
  return mailbox;
}

test("dead, ended, and unreadable observation evidence have explicit bounded results", async (t) => {
  await t.test("dead worker", async (t) => {
    const { directory, storage } = pendingMailbox(t);
    const result = await awaitRevision(directory, sha, {
      storage,
      workerLiveness: () => "dead",
    });
    assert.equal(result.unresolvedReason, "observation_unavailable");
    assert.equal(result.detail, "worker_exited");
  });

  await t.test("ended observation", async (t) => {
    const { directory, storage } = pendingMailbox(t);
    publishJson(directory, "result.json", { status: "finished" });
    const result = await awaitRevision(directory, sha, {
      storage,
      workerLiveness: () => "alive",
    });
    assert.equal(result.unresolvedReason, "observation_unavailable");
    assert.equal(result.detail, "observation_ended");
  });

  await t.test("unreadable coverage", async (t) => {
    const { directory, storage } = pendingMailbox(t);
    writeFileSync(join(directory, "coverage", `${sha}.json`), "not json");
    const result = await awaitRevision(directory, sha, {
      storage,
      workerLiveness: () => "alive",
    });
    assert.equal(result.unresolvedReason, "evidence_unreadable");
    assert.equal(result.effectiveEvidence.source, "unreadable");
  });
});
