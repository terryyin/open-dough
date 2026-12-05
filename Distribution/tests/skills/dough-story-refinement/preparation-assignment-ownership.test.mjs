// What became of the assignment a workspace announced, read from trunk at a
// revision: only the allocation the workspace recorded counts as its own, so
// a later allocation of the same name it fast-forwarded to is never held by
// it, and a retained continuation continues only the held allocation and
// agent it expects. The commands that act on each state own their own
// journeys.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import {
  heldAsExpected,
  recordAllocation,
  workspaceAssignment,
} from "../../../src/skills/dough-story-refinement/scripts/preparation-assignment-ownership.mjs";
import {
  identityC,
  profileOf,
} from "./preparation-assignment-test-fixtures.mjs";

const yuiPreparingC = {
  agentProfiles: [
    makeMe.anAgentProfile
      .preparing({ name: "Yui", identity: identityC })
      .please(),
  ],
};

// Trunk where Yui's allocation A for story C ended and allocation B of the
// same name for the same story followed; the checkout recorded A as its own.
async function workspaceThatAnnouncedA(t) {
  const { integration, revisions } = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("queued", {})
      .withRevision("A", yuiPreparingC)
      .withRevision("end", { remove: [profileOf("Yui")] })
      .withRevision("B", yuiPreparingC)
      .please(),
  );
  await recordAllocation(integration, revisions.A);
  return { workspace: integration, revisions };
}

test("trunk still recording the workspace's own allocation holds it", async (t) => {
  const { workspace, revisions } = await workspaceThatAnnouncedA(t);
  const found = await workspaceAssignment(
    { workspace, identity: identityC },
    revisions.A,
  );
  assert.equal(found.state, "held");
  assert.equal(found.own.allocation, revisions.A);
});

test("a later allocation of the same name is a successor of the ended one, never the workspace's own", async (t) => {
  const { workspace, revisions } = await workspaceThatAnnouncedA(t);
  const found = await workspaceAssignment(
    { workspace, identity: identityC },
    revisions.B,
  );
  assert.equal(found.state, "ended");
  assert.equal(found.endedBy, revisions.end);
  assert.equal(found.successor, revisions.B);
});

test("an announcement trunk never took is unconfirmed", async (t) => {
  const { workspace, revisions } = await workspaceThatAnnouncedA(t);
  const found = await workspaceAssignment(
    { workspace, identity: identityC },
    revisions.queued,
  );
  assert.equal(found.state, "unconfirmed");
});

test("a held assignment of another story is reported as assigned, not as the request's", async (t) => {
  const { workspace, revisions } = await workspaceThatAnnouncedA(t);
  const found = await workspaceAssignment(
    { workspace, identity: "SEED-B#b" },
    revisions.A,
  );
  assert.equal(found.state, "none");
  assert.equal(found.assigned.allocation, revisions.A);
});

test("a continuation expecting the held allocation and agent continues it", async (t) => {
  const { workspace, revisions } = await workspaceThatAnnouncedA(t);
  const request = {
    workspace,
    identity: identityC,
    expectedAllocation: revisions.A,
    expectedAgent: "Yui-chan",
  };
  const found = await workspaceAssignment(request, revisions.A);
  assert.equal(heldAsExpected(request, found), true);
});

for (const [mismatch, expected] of [
  ["agent", { expectedAgent: "Akiho-chan" }],
  ["allocation", { expectedAllocation: "a later allocation" }],
]) {
  test(`a continuation expecting another ${mismatch} than the held one is refused`, async (t) => {
    const { workspace, revisions } = await workspaceThatAnnouncedA(t);
    const request = { workspace, identity: identityC, ...expected };
    const found = await workspaceAssignment(request, revisions.A);
    assert.equal(heldAsExpected(request, found), false);
  });
}
