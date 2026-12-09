// Managed delivery authority, previously published base, and coverage-gap
// cases.
import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  lsRemoteSha,
  trunkWithHumanEditTarget,
} from "./publication-test-fixtures.mjs";
import { createManagedFixture } from "./execution-increment-managed-delivery-test-fixtures.mjs";
import { deliverThroughCli } from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";
import {
  assertUnpublishedBaseRefused,
  commitOverDeveloperWork,
  unpublishedBaseCases,
} from "./unpublished-base-test-fixtures.mjs";

const trunkTarget = "refs/heads/main";

test("the installed deliver command keeps a local-only increment unpublished and unobserved", async (t) => {
  const fixture = await createManagedFixture({ platform: ".claude" });
  t.after(fixture.cleanup);

  const { delivered } = await deliverThroughCli(fixture, {
    base: fixture.trunkSha,
    extra: ["--authority", "local-only"],
  });
  assert.equal(delivered.publication, "pending");
  assert.equal(delivered.report, "local-only");
  assert.equal(delivered.receipt, null);
  assert.equal(delivered.observation, null);
  assert.equal(
    await lsRemoteSha(fixture.origin, trunkTarget),
    fixture.trunkSha,
  );
  assert.equal(existsSync(fixture.storage), false);
});

test("a Claude delivery whose hook does not confirm readiness reports an unavailable bridge and keeps acceptance", async (t) => {
  const fixture = await createManagedFixture({ platform: ".claude" });
  t.after(fixture.cleanup);
  // An installed hook that answers without delivering (as when disabled).
  writeFileSync(
    join(fixture.skill, "scripts/ci-host-hook.mjs"),
    'process.stdout.write("{}\\n");\n',
  );

  const { delivered } = await deliverThroughCli(fixture, {
    base: fixture.trunkSha,
    env: { ...fixture.env, CLAUDE_CODE_SESSION_ID: "claude-coordinator" },
  });
  assert.equal(delivered.publication, "accepted");
  assert.equal(delivered.observation.state, "unobserved");
  assert.equal(
    delivered.observation.reason,
    "host bridge did not confirm CI_MONITOR_READY",
  );
  assert.equal(delivered.observation.directory, undefined);
  assert.equal(
    await lsRemoteSha(fixture.origin, trunkTarget),
    delivered.receipt.sha,
  );
});

for (const { trunkAdvanced, pendingEdit } of unpublishedBaseCases) {
  test(`the deliver command refuses a base the remote does not hold${trunkAdvanced ? " after trunk advanced" : ""} before any rebase or push`, async (t) => {
    const fixture = await createManagedFixture({
      description: trunkWithHumanEditTarget,
      platform: ".claude",
      checkout: "integration",
    });
    t.after(fixture.cleanup);
    const staged = await commitOverDeveloperWork(fixture, {
      trunkAdvanced,
      pendingEdit,
    });
    const env = { ...fixture.env };
    delete env.CLAUDE_CODE_SESSION_ID;

    const { delivered, code } = await deliverThroughCli(fixture, {
      base: staged.developerSha,
      workspace: fixture.integration,
      branch: "main",
      extra: ["--default-checkout", fixture.integration],
      env,
    });

    assert.equal(code, 1);
    assert.equal(delivered.report, "unpublished-base");
    await assertUnpublishedBaseRefused(delivered, fixture, staged);
  });
}
