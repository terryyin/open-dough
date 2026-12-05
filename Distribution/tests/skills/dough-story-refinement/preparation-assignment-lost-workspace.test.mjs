// Releasing a lost workspace's preparation assignment by profile and
// allocation: which assignment a request addresses is decided directly on a
// local trunk; the production `abandon --profile` command, run from the
// integration checkout, publishes only the confirmed end, and nothing else on
// remote trunk or in that checkout changes.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import {
  materializeLocalCheckout,
  materializeRepository,
} from "../../support/repository-fixture.mjs";
import { addressedAssignment } from "../../../src/skills/dough-story-refinement/scripts/preparation-assignment-lost-workspace.mjs";
import {
  abandonLostPreparation,
  backlogFile,
  createWorkspace,
  git,
  identityC,
  lsRemoteSha,
  profileOf,
  remoteChanges,
  remoteFile,
  revParse,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";
import { snapshot } from "./preparation-assignment-recovery-fixtures.mjs";

const remoteTip = (trunk) => lsRemoteSha(trunk.origin, "refs/heads/main");

const profile = profileOf("Yui");
const preparing = (name) => ({
  agentProfiles: [
    makeMe.anAgentProfile.preparing({ name, identity: identityC }).please(),
  ],
});

// Trunk where Yui's allocation A for story C ended and allocation B of the
// same name followed, beside Akiho's execution assignment.
async function lostTrunk(t) {
  const { integration, revisions } = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("queued", {
        agentProfiles: [
          makeMe.anAgentProfile
            .executing({ name: "Akiho", identity: "SEED-A#a" })
            .please(),
        ],
      })
      .withRevision("A", preparing("Yui"))
      .withRevision("end", { remove: [profile] })
      .withRevision("B", preparing("Yui"))
      .please(),
  );
  const address = (ref, fields) =>
    addressedAssignment({ integration, profile, ...fields }, ref);
  return { address, revisions };
}

test("only the developer's confirmation of the exact held allocation addresses it", async (t) => {
  const { address, revisions } = await lostTrunk(t);
  const found = await address(revisions.A, {
    allocation: revisions.A,
    confirmedAbandoned: true,
  });
  assert.equal(found.state, "held");
  assert.equal(found.own.allocation, revisions.A);
});

for (const [unaddressed, fields, status] of [
  ["no allocation", {}, "confirmation-required"],
  ["an unconfirmed allocation", { allocation: "A" }, "confirmation-required"],
  [
    "another allocation",
    { allocation: "queued", confirmedAbandoned: true },
    "allocation-mismatch",
  ],
  [
    "an execution profile",
    { profile: profileOf("Akiho"), allocation: "A", confirmedAbandoned: true },
    "not-preparation",
  ],
  [
    "a path trunk does not hold",
    { profile: profileOf("Rina"), allocation: "A", confirmedAbandoned: true },
    "no-assignment",
  ],
])
  test(`a request naming ${unaddressed} addresses nothing to publish`, async (t) => {
    const { address, revisions } = await lostTrunk(t);
    const allocation = revisions[fields.allocation];
    const found = await address(revisions.A, { ...fields, allocation });
    assert.equal(found.state, "stopped");
    assert.equal(found.receipt.status, status);
  });

test("a confirmed earlier allocation is ended, with a later one of the same name as its successor", async (t) => {
  const { address, revisions } = await lostTrunk(t);
  const found = await address(revisions.B, {
    allocation: revisions.A,
    confirmedAbandoned: true,
  });
  assert.equal(found.state, "ended");
  assert.equal(found.endedBy, revisions.end);
  assert.equal(found.successor, revisions.B);
});

test("a lost workspace's preparation assignment ends in one commit only once confirmed, and repeating it publishes nothing", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const { workspace } = await createWorkspace(trunk, "c");
  const { receipt: announced } = await startPreparation(
    trunk,
    workspace,
    identityC,
  );
  assert.equal(announced.status, "announced", JSON.stringify(announced));
  assert.equal(announced.profile, profile);
  // The announcing workspace is lost; the integration checkout holds a
  // developer's pending edit.
  await git(trunk.integration, "worktree", "remove", "--force", workspace);
  await git(
    trunk.integration,
    "pull",
    "--quiet",
    "--ff-only",
    "origin",
    "main",
  );
  writeFileSync(join(trunk.integration, "trunk.txt"), "base\nhuman edit\n");
  const checkout = await snapshot(trunk.integration, ["trunk.txt"]);
  const held = await remoteTip(trunk);
  const queue = await remoteFile(trunk, held, backlogFile);

  // Without confirmation, the receipt reports what holds the name.
  const unconfirmed = await abandonLostPreparation(trunk, profile);
  assert.equal(unconfirmed.code, 1);
  assert.equal(unconfirmed.receipt.status, "confirmation-required");
  assert.equal(unconfirmed.receipt.allocation, announced.allocation);
  assert.equal(await remoteTip(trunk), held);

  const confirmed = [
    ...["--allocation", announced.allocation],
    "--confirmed-abandoned",
  ];
  const { code, receipt } = await abandonLostPreparation(
    trunk,
    profile,
    confirmed,
  );
  assert.equal(code, 0, JSON.stringify(receipt));
  assert.equal(receipt.status, "abandoned");
  assert.equal(receipt.allocation, announced.allocation);
  const ended = await remoteTip(trunk);
  assert.equal(receipt.publishedSha, ended);
  assert.equal(await revParse(trunk.origin, `${ended}^`), held);
  assert.deepEqual(await remoteChanges(trunk, ended), [`D\t${profile}`]);
  assert.equal(await remoteFile(trunk, ended, backlogFile), queue);
  assert.equal(receipt.refresh.result, "deferred");
  assert.equal(receipt.refresh.reason, "pending-edit");
  assert.deepEqual(await snapshot(trunk.integration, ["trunk.txt"]), checkout);

  const again = await abandonLostPreparation(trunk, profile, confirmed);
  assert.equal(again.receipt.status, "already-released");
  assert.equal(again.receipt.endedBy, ended);
  assert.equal(await remoteTip(trunk), ended);
});
