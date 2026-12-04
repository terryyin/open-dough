// Codex managed delivery never borrows a stream it was not given: without its
// retained coordinator and directory, installed `deliver` reports the gap even
// beside a live foreign stream, with real workers. Streams are starting
// conditions only; every receipt below is a product outcome.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readWorkerIdentity } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  createManagedFixture,
  watchCount,
} from "./execution-increment-managed-delivery-test-fixtures.mjs";
import { deliverThroughCli } from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";
import {
  armStream,
  isLiveStream,
} from "./execution-increment-managed-delivery-codex-test-fixtures.mjs";
import {
  commitIncrement,
  coverage,
  trunkTarget,
} from "./execution-increment-managed-delivery-owner-test-fixtures.mjs";
import { lsRemoteSha } from "./publication-test-fixtures.mjs";

// Every gap names the retained inputs and the arming step that recover it.
const recoveryInput = [
  /--observer-directory/,
  /ci-mailbox\.mjs stream --execution owner\/project main --coordinator <value>/,
  /ci-notify-codex\.md/,
];

// Delivers one new increment per call and asserts its accepted publication
// stands whatever the observation result.
function deliveries(fixture) {
  let base = fixture.trunkSha;
  let count = 0;
  return async (extra) => {
    if (count > 0) await commitIncrement(fixture, `increment-${count}`);
    count += 1;
    const { delivered, code } = await deliverThroughCli(fixture, {
      host: "codex",
      base,
      extra,
    });
    assert.equal(code, 0);
    assert.equal(delivered.publication, "accepted");
    assert.equal(
      await lsRemoteSha(fixture.origin, trunkTarget),
      delivered.receipt.sha,
    );
    assert.equal(delivered.startReceipt, null);
    base = delivered.receipt.sha;
    return delivered;
  };
}

function assertGap(delivered, ownership, reason) {
  assert.equal(delivered.observation.state, "unobserved");
  assert.equal(delivered.observation.pendingCi, "unobserved");
  assert.equal(delivered.observation.ownership, ownership);
  assert.match(delivered.observation.reason, reason);
  for (const input of recoveryInput)
    assert.match(delivered.observation.reason, input);
}

test("a Codex delivery without its retained coordinator and directory reports the ownership gap even when one foreign stream is live", async (t) => {
  const fixture = await createManagedFixture();
  t.after(fixture.cleanup);
  const sibling = await armStream(fixture, { coordinator: "sibling" });
  const deliver = deliveries(fixture);

  for (const [extra, missing] of [
    [[], /--coordinator and --observer-directory were not supplied/],
    [
      ["--observer-directory", sibling.directory],
      /--coordinator was not supplied/,
    ],
    [["--coordinator", "sibling"], /--observer-directory was not supplied/],
  ]) {
    const delivered = await deliver(extra);
    assertGap(delivered, "unidentified", missing);
    assert.equal(delivered.observation.directory, undefined);
  }

  assert.deepEqual(coverage(sibling.directory), []);
  assert.equal(isLiveStream(fixture, sibling.directory), true);
  assert.equal(readWorkerIdentity(sibling.directory).pid, sibling.pid);
  assert.equal(watchCount(fixture.storage), 1);
});
