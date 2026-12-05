// The project's `nerds` setting at trunk selects the rotation a preparation
// announcement draws its agent from; a profile of either collection stays
// held. Selection at a revision is owned by
// Distribution/tests/skills/dough-execute-plan/agent-assignments.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  createWorkspace,
  identityC,
  lsRemoteSha,
  profileOf,
  remoteProfileNames,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";
import { makeMe } from "../../support/makeMe.mjs";

test("a held current-rotation profile stays held when nerds is set, and the next agent is a nerd", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC)
      .withRevision("assign-yui", {
        message: "assign Yui",
        agentProfiles: [
          makeMe.anAgentProfile
            .preparing({ name: "Yui", identity: "SEED-A#a" })
            .please(),
        ],
      })
      .withRevision("settings", {
        files: { ".planning/open-dough.json": '{"nerds":true}\n' },
      })
      .please(),
  );
  t.after(trunk.cleanup);
  const { workspace } = await createWorkspace(trunk, "c");
  const { receipt } = await startPreparation(trunk, workspace, identityC);
  assert.equal(receipt.status, "announced", JSON.stringify(receipt));
  assert.equal(receipt.agent, "terry-chan");
  assert.deepEqual((await remoteProfileNames(trunk)).sort(), [
    profileOf("terry"),
    profileOf("Yui"),
  ]);
});

test("an invalid setting refuses the announcement, naming the file and key, and publishes nothing", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC)
      .withRevision("settings", {
        files: { ".planning/open-dough.json": '{"nerds":"yes"}' },
      })
      .please(),
  );
  t.after(trunk.cleanup);
  const tip = await lsRemoteSha(trunk.origin, "refs/heads/main");
  const { workspace } = await createWorkspace(trunk, "c");
  const { code, receipt } = await startPreparation(trunk, workspace, identityC);
  assert.equal(code, 1);
  assert.equal(
    receipt.status,
    "agent-setting-invalid",
    JSON.stringify(receipt),
  );
  assert.match(receipt.error, /\.planning\/open-dough\.json/);
  assert.match(receipt.error, /"nerds"/);
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), tip);
});
