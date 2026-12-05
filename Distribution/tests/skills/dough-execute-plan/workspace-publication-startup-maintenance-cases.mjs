// Local default-checkout maintenance remains separate from accepted claims.
// Which refresh each checkout state gets is proved at the refresh itself
// (publication-checkout-*.test.mjs); accepted starts report it as here.
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { lsRemoteSha, revParse } from "./publication-test-fixtures.mjs";
import { identityA } from "./workspace-publication-fixtures.mjs";
import { reportedMaintenance } from "../../../src/skills/dough-execute-plan/scripts/execution-start-maintenance.mjs";
import {
  resumeArgs,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

test("the start reports an earlier distinct refresh issue only while refresh remains unresolved", () => {
  const lock = {
    result: "deferred",
    reason: "ongoing-operation",
    head: "a",
    status: null,
  };
  const diverged = {
    result: "stopped",
    reason: "diverged",
    head: "a",
    status: "",
  };
  const advanced = { result: "advanced", reason: null, head: "b", status: "" };
  assert.deepEqual(reportedMaintenance(lock, diverged), {
    maintenance: { result: "deferred", reason: "ongoing-operation" },
    earlierMaintenance: { result: "stopped", reason: "diverged" },
  });
  assert.deepEqual(reportedMaintenance(advanced, lock), {
    maintenance: { result: "advanced" },
  });
  assert.deepEqual(reportedMaintenance(lock, { ...lock }), {
    maintenance: { result: "deferred", reason: "ongoing-operation" },
  });
  const failed = {
    result: "deferred",
    reason: "refresh-failed",
    error: "fetch failed",
  };
  assert.deepEqual(reportedMaintenance(failed), { maintenance: failed });
});

test("accepted claim with deferred refresh resumes local maintenance only", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const pending = join(trunk.integration, "pending.txt");
  writeFileSync(pending, "pending edit\n");
  const first = await startProcess(trunk, "a", identityA).result;
  assert.equal(first.receipt.ok, true, JSON.stringify(first));
  assert.deepEqual(first.receipt.maintenance, {
    result: "deferred",
    reason: "pending-edit",
  });
  assert.equal(await revParse(trunk.integration, "HEAD"), trunk.trunkSha);
  rmSync(pending);
  const resumed = await startProcess(
    trunk,
    "a",
    identityA,
    resumeArgs(first.receipt),
  ).result;
  assert.equal(resumed.receipt.ok, true, JSON.stringify(resumed));
  assert.equal(resumed.receipt.status, "resumed");
  assert.equal(
    await revParse(trunk.integration, "HEAD"),
    first.receipt.publishedSha,
  );
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    first.receipt.publishedSha,
  );
});
