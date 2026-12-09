// A Cursor coordinator's delivery from its own Shell is identified by its own
// conversation variable and keeps its real generation as the gate, through
// the installed `deliver` and Cursor hook with real workers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lsRemoteSha } from "./publication-test-fixtures.mjs";
import {
  createManagedFixture,
  waitForFailureEvent,
} from "./execution-increment-managed-delivery-test-fixtures.mjs";
import {
  cursorHookInput,
  deliverThroughCli,
  invokeInstalledCursorHook,
} from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";

for (const receipt of ["with", "without"]) {
  test(`a Cursor coordinator's delivery from its own Shell is observed in its real generation, ${receipt} the deliver receipt in the hook output`, async (t) => {
    const fixture = await createManagedFixture();
    t.after(fixture.cleanup);
    const env = { ...fixture.env, CURSOR_CONVERSATION_ID: "conv-1" };
    delete env.CLAUDE_CODE_SESSION_ID;

    const { delivered, stdout } = await deliverThroughCli(fixture, {
      host: "cursor",
      base: fixture.trunkSha,
      env,
    });
    assert.equal(delivered.publication, "accepted");
    assert.equal(delivered.observation.state, "attached");
    assert.equal(
      await lsRemoteSha(fixture.origin, "refs/heads/exec/story"),
      "",
    );

    fixture.releaseFailure(delivered.receipt.sha, "main");
    await waitForFailureEvent(delivered.observation.directory);
    const output = receipt === "with" ? stdout : "";
    const notified = await invokeInstalledCursorHook(
      fixture,
      cursorHookInput("conv-1", "coordinator-real-turn", output),
      env,
    );
    assert.match(notified.additional_context ?? "", /CI_FAILURE/);
    assert.match(
      notified.additional_context,
      new RegExp(delivered.receipt.sha, "i"),
    );
  });
}
