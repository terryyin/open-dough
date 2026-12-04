// Choosing the session a managed delivery acts for, over typed input: the
// explicit --session-json, the supplied environment, and the owner the
// installed hook would claim for that session.
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { test } from "node:test";
import {
  eventRecipient,
  hostSessionOwner,
  resolveHostSession,
  withExplicitSession,
} from "../../../src/skills/dough-execute-plan/scripts/ci-host-bridge.mjs";
import { hostInputOwner } from "../../../src/skills/dough-execute-plan/scripts/ci-observer-owner.mjs";

const root = tmpdir();
const ambientClaude = { CLAUDE_CODE_SESSION_ID: "ambient-claude-session" };
const select = (host, sessionJson, env) =>
  resolveHostSession({ host, env, ...withExplicitSession({ sessionJson }) });

test("explicit session JSON, with its owner metadata, wins over a different ambient Claude session", () => {
  const explicit = { session_id: "explicit-owner", agent_id: "explicit-agent" };

  assert.deepEqual(
    select("claude", JSON.stringify(explicit), ambientClaude),
    explicit,
  );
  assert.deepEqual(select("claude", undefined, ambientClaude), {
    session_id: "ambient-claude-session",
  });
});

test("malformed explicit session JSON is refused rather than replaced by the ambient session", () => {
  assert.throws(
    () => select("claude", "{not json", ambientClaude),
    SyntaxError,
  );
});

test("Cursor and Codex never adopt the ambient Claude session", () => {
  assert.equal(select("cursor", undefined, ambientClaude), undefined);
  assert.equal(select("codex", undefined, ambientClaude), undefined);
  assert.deepEqual(
    select("cursor", undefined, {
      ...ambientClaude,
      CURSOR_CONVERSATION_ID: "conv-1",
    }),
    { conversation_id: "conv-1" },
  );
});

test("a delivery naming another session or an agent_id acts for that owner, which the hook claims from that session's input", () => {
  const owner = (session) =>
    hostSessionOwner({ host: "claude", session, root });
  const caller = owner(select("claude", undefined, ambientClaude));
  const named = owner(
    select("claude", '{"session_id":"earlier"}', ambientClaude),
  );
  const agent = owner(
    select(
      "claude",
      '{"session_id":"ambient-claude-session","agent_id":"child"}',
      ambientClaude,
    ),
  );

  assert.equal(new Set([caller, named, agent]).size, 3);
  assert.equal(
    named,
    hostInputOwner({ session_id: "earlier" }, "claude", root),
  );
  assert.equal(
    agent,
    hostInputOwner(
      { session_id: "ambient-claude-session", agent_id: "child" },
      "claude",
      root,
    ),
  );
  assert.equal(
    hostSessionOwner({
      host: "cursor",
      session: { conversation_id: "conv-1" },
      root,
    }),
    hostInputOwner({ conversation_id: "conv-1" }, "cursor", root),
  );
  assert.equal(hostSessionOwner({ host: "claude", root }), undefined);
});

test("the receipt names the selected session and whether explicit input named it", () => {
  assert.match(
    eventRecipient({
      host: "claude",
      session: { session_id: "parent", agent_id: "child" },
      env: ambientClaude,
    }),
    /^Claude Code session parent agent child, named by --session-json; a caller that is not that coordinator receives none/,
  );
  assert.match(
    eventRecipient({ host: "claude", env: ambientClaude }),
    /^Claude Code session ambient-claude-session, named by CLAUDE_CODE_SESSION_ID; an observer claimed with an agent_id is named only by --session-json/,
  );
  assert.equal(
    eventRecipient({ host: "cursor", env: ambientClaude }),
    undefined,
  );
});
