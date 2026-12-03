import assert from "node:assert/strict";
import { test } from "node:test";
import { transportBoundSetting } from "../../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { boundMs } from "../dough-execute-plan/execution-increment-managed-delivery-transport-test-fixtures.mjs";
import { installTransportStall } from "../dough-execute-plan/publication-stall-test-fixtures.mjs";
import {
  lsRemoteSha,
  revParse,
} from "../dough-execute-plan/publication-test-fixtures.mjs";
import {
  closingStory,
  earlierNativeSession,
  landed,
  publishEarlierSessionRecord,
  pulledBeforeOneUnpublishedEdit,
  resumeInLandCheckout,
  targetRef,
} from "./session-close-test-fixtures.mjs";

test("a close stops after fetching its native record on push rejection", async (t) => {
  let checkout;
  let earlier;
  let earlierRecordTip;
  const observedTips = [];
  const pushAttempts = [];
  const { fixture, closed } = await landed(
    t,
    {},
    {
      validate: async () => true,
      onFetchedTarget: ({ remoteTip }) => {
        observedTips.push(remoteTip);
      },
      beforePush: async ({ attempt }) => {
        pushAttempts.push(attempt);
        if (attempt === 0) {
          earlierRecordTip = await publishEarlierSessionRecord(
            checkout,
            earlier,
          );
        }
      },
    },
    (ready) => {
      checkout = ready;
      earlier = earlierNativeSession(ready);
    },
    pulledBeforeOneUnpublishedEdit,
  );

  assert.deepEqual(observedTips, [fixture.trunkSha]);
  assert.deepEqual(pushAttempts, [0]);
  assert.equal(closed.work.status, "session-identity-missing");
  assert.ok(closed.work.error.includes(earlier.sessionId));
  assert.equal(closed.record.status, "not-published");
  assert.equal(await lsRemoteSha(fixture.origin, targetRef), earlierRecordTip);
  assert.equal(await revParse(fixture.execution, "HEAD"), fixture.candidateSha);
});

test("a stalled native identity fetch preserves the work and its transport result", async (t) => {
  let stall;
  const { fixture, closed } = await landed(
    t,
    {},
    {},
    async (checkout) => {
      earlierNativeSession(checkout);
      stall = await installTransportStall({
        fixture: checkout.fixture,
        workspace: checkout.execution,
        origin: checkout.origin,
      });
      stall.stall({ service: "upload-pack" });
      const previous = process.env[transportBoundSetting];
      process.env[transportBoundSetting] = String(boundMs);
      t.after(async () => {
        if (previous === undefined) delete process.env[transportBoundSetting];
        else process.env[transportBoundSetting] = previous;
        await stall.cleanup();
      });
    },
    pulledBeforeOneUnpublishedEdit,
  );

  assert.deepEqual(closed.work, {
    ok: false,
    publication: "stopped",
    status: "transport-timeout",
    receipt: null,
    candidate: fixture.candidateSha,
    preRebaseSha: fixture.candidateSha,
    previouslyPublishedBase: fixture.trunkSha,
    suffixBase: fixture.trunkSha,
    reconciliations: 0,
    stage: "fetch",
    remoteTip: null,
    pushIssued: false,
    boundMs,
    remote: "origin",
    target: targetRef,
  });
  assert.equal(closed.record.status, "not-published");

  await assert.rejects(
    resumeInLandCheckout(fixture, {
      session: { workflow: "ad-hoc", story: closingStory },
      candidateSha: fixture.candidateSha,
      suffixBase: fixture.trunkSha,
    }),
    {
      code: "transport-timeout",
      stage: "fetch",
      pushIssued: false,
      pushCount: 0,
    },
  );
  assert.deepEqual(
    stall.calls().map(({ service }) => service),
    ["upload-pack", "upload-pack"],
  );
  assert.equal(await lsRemoteSha(fixture.origin, targetRef), fixture.trunkSha);
  assert.equal(await revParse(fixture.execution, "HEAD"), fixture.candidateSha);
});
