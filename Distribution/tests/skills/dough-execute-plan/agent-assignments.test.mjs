// The agent an assignment draws, read from trunk at a revision: the project's
// `nerds` setting there selects the rotation, every profile file occupies its
// name, and a full or unreadable rotation stops with what the caller passes.
// Rotation order itself is owned by
// Distribution/tests/support/product-backlog-agent-profile.test.mjs.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { selectAgent } from "../../../src/skills/dough-execute-plan/scripts/agent-assignments.mjs";
import {
  agentSettingsPath,
  nerdAgentNames,
} from "../../../src/skills/dough-product-backlog/scripts/product-backlog-agent-rotation.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { backlogPath } from "../../support/repositoryTestData.mjs";

const nerdsOn = { files: { [agentSettingsPath]: '{"nerds":true}\n' } };
const holding = (...names) => ({
  agentProfiles: names.map((name) =>
    makeMe.anAgentProfile.preparing({ name, identity: "SEED-A#a" }).please(),
  ),
});

async function trunkAt(t, ...revisions) {
  const repository = revisions.reduce(
    (builder, facts, index) => builder.withRevision(`r${index}`, facts),
    makeMe.aRepository,
  );
  const { integration, trunkSha } = await materializeLocalCheckout(
    t,
    repository.please(),
  );
  return { cwd: integration, rev: trunkSha };
}

test("the setting at the revision selects the nerds rotation whatever the checkout holds", async (t) => {
  const { cwd, rev } = await trunkAt(t, holding("Yui"), nerdsOn);
  writeFileSync(join(cwd, agentSettingsPath), "{nope");
  const chosen = await selectAgent({ cwd, host: "claude" }, rev, backlogPath);
  assert.deepEqual(chosen, {
    ok: true,
    agent: { name: "terry", host: "claude" },
  });
});

test("the next name follows the most recently added profile, and a profile of either activity holds its name", async (t) => {
  const { cwd, rev } = await trunkAt(
    t,
    {
      agentProfiles: [
        makeMe.anAgentProfile
          .executing({ name: "Sola", identity: "SEED-X#x" })
          .please(),
      ],
    },
    holding("Yuma"),
  );
  const chosen = await selectAgent({ cwd }, rev, backlogPath);
  assert.deepEqual(chosen, { ok: true, agent: { name: "Yua" } });
});

test("every nerds name held stops with each occupied profile and the caller's fields", async (t) => {
  const { cwd, rev } = await trunkAt(t, nerdsOn, holding(...nerdAgentNames));
  const chosen = await selectAgent({ cwd }, rev, backlogPath, {
    workspace: "w",
  });
  assert.equal(chosen.status, "agent-unavailable");
  assert.equal(chosen.workspace, "w");
  assert.match(chosen.error, /every agent name is held on remote trunk/);
  assert.deepEqual(
    chosen.occupied.map(({ agent }) => agent).sort(),
    nerdAgentNames.map((name) => `${name}-chan`).sort(),
  );
});

test("an unreadable setting at the revision stops with the caller's fields", async (t) => {
  const { cwd, rev } = await trunkAt(t, {
    files: { [agentSettingsPath]: '{"nerds":"yes"}' },
  });
  const chosen = await selectAgent({ cwd }, rev, backlogPath, {
    workspace: "w",
  });
  assert.equal(chosen.status, "agent-setting-invalid");
  assert.equal(chosen.workspace, "w");
  assert.match(chosen.error, /\.planning\/open-dough\.json/);
});
