// A managed-delivery receipt names the session whose tool calls receive its
// observer's events, through the installed `deliver` and Claude Code hook
// with real workers and a controlled CI provider: a caller naming another
// session receives none of that observer's events.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createManagedFixture,
  waitForFailureEvent,
} from "./execution-increment-managed-delivery-test-fixtures.mjs";
import {
  claudeHookInput,
  deliverThroughCli,
  invokeInstalledClaudeHook,
} from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";
import { commitIncrement } from "./execution-increment-managed-delivery-owner-test-fixtures.mjs";

test("a delivery that names another session reuses that session's observer, says so on its receipt, and its failure reaches the named session's hook and never the caller's", async (t) => {
  const fixture = await createManagedFixture({ platform: ".claude" });
  t.after(fixture.cleanup);
  const as = (session) => ({ ...fixture.env, CLAUDE_CODE_SESSION_ID: session });

  const { delivered: first } = await deliverThroughCli(fixture, {
    base: fixture.trunkSha,
    env: as("earlier-session"),
  });
  assert.equal(first.observation.state, "attached");
  assert.match(
    first.observation.notifies,
    /^Claude Code session earlier-session, named by CLAUDE_CODE_SESSION_ID/,
  );

  await commitIncrement(fixture, "second");
  const { delivered } = await deliverThroughCli(fixture, {
    base: first.receipt.sha,
    extra: [
      "--session-json",
      JSON.stringify({ session_id: "earlier-session" }),
    ],
    env: as("later-session"),
  });
  assert.equal(delivered.publication, "accepted");
  assert.equal(delivered.observation.state, "reused");
  assert.equal(delivered.observation.directory, first.observation.directory);
  assert.match(
    delivered.observation.notifies,
    /^Claude Code session earlier-session, named by --session-json; a caller that is not that coordinator receives none of this observer's events/,
  );

  fixture.releaseFailure(delivered.receipt.sha, "main");
  await waitForFailureEvent(delivered.observation.directory);
  assert.deepEqual(
    await invokeInstalledClaudeHook(
      fixture,
      claudeHookInput("later-session"),
      as("later-session"),
    ),
    {},
  );
  const named = await invokeInstalledClaudeHook(
    fixture,
    claudeHookInput("earlier-session"),
    as("earlier-session"),
  );
  assert.match(named.hookSpecificOutput.additionalContext, /CI_FAILURE/);
});
