// A cloud host's preparation start when the target moves past the revision its
// launch verified, or its push goes unanswered: the announcement is made once
// on that revision or not at all.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { advanceOriginFromAnotherWriter } from "../dough-execute-plan/publication-test-fixtures.mjs";
import {
  assertAnnouncedOnceOn,
  hostedClone,
  pinnedAt,
  standing,
} from "./preparation-assignment-hosted-fixtures.mjs";
import {
  loseOriginDuringNextPush,
  raceNextPush,
  remoteSubjects,
  snapshot,
} from "./preparation-assignment-recovery-fixtures.mjs";
import {
  createWorkspace,
  remoteProfileNames,
  revParse,
  seedC,
} from "./preparation-assignment-test-fixtures.mjs";

test("a target that moved past the requested revision is refused with both revisions, on a retry too", async (t) => {
  const hosted = await hostedClone(t);
  const { trunk, workspace, start } = hosted;
  const advanced = await advanceOriginFromAnotherWriter(trunk.origin);
  const before = await standing(hosted);

  for (const attempt of ["first", "retry"]) {
    const { code, receipt } = await start(pinnedAt(trunk.trunkSha));
    assert.equal(code, 1, attempt);
    assert.equal(receipt.status, "hosted-revision-moved", attempt);
    assert.equal(receipt.requestedRevision, trunk.trunkSha);
    assert.equal(receipt.observedRevision, advanced);
    assert.deepEqual(await standing(hosted), before);
    assert.equal(existsSync(workspace), false);
  }
});

for (const { workspace: kind, existing } of [
  { workspace: "a workspace it created", existing: false },
  { workspace: "an existing workspace", existing: true },
])
  test(`another writer publishing between the start's fetch and its push refuses the announcement from ${kind}`, async (t) => {
    const hosted = await hostedClone(t);
    const { trunk, clone, start } = hosted;
    const at = existing
      ? (await createWorkspace(trunk, "existing")).workspace
      : hosted.workspace;
    const found = existing && (await snapshot(at, [seedC]));
    await raceNextPush(trunk, clone, { "rival.txt": "their work\n" });
    const before = await standing(hosted);

    const { code, receipt } = await start(pinnedAt(trunk.trunkSha), { at });
    const rival = await revParse(trunk.origin, "main");
    assert.equal(
      receipt.status,
      "hosted-revision-moved",
      JSON.stringify(receipt),
    );
    assert.equal(code, 1);
    assert.equal(receipt.requestedRevision, trunk.trunkSha);
    assert.equal(receipt.observedRevision, rival);
    // The rival's commit is all origin gained.
    assert.equal((await remoteSubjects(trunk))[0], "rival writer");
    assert.equal(await revParse(trunk.origin, `${rival}^`), trunk.trunkSha);
    assert.deepEqual(await remoteProfileNames(trunk), []);
    assert.deepEqual(await standing(hosted), {
      ...before,
      origin: `refs/heads/main ${rival}\n`,
    });
    assert.equal(existsSync(at), existing);
    if (existing) assert.deepEqual(await snapshot(at, [seedC]), found);
  });

test("an accepted announcement whose response was lost is continued, also after another writer advanced the target", async (t) => {
  const { trunk, start } = await hostedClone(t);
  const pin = trunk.trunkSha;
  const restore = loseOriginDuringNextPush(trunk, { accepted: true });
  const uncertain = await start(pinnedAt(pin));
  restore();
  assert.equal(
    uncertain.receipt.status,
    "unpublished",
    JSON.stringify(uncertain),
  );
  const { candidateSha } = uncertain.receipt;
  assert.equal(uncertain.receipt.requestedRevision, pin);
  assert.equal(await revParse(trunk.origin, "main"), candidateSha);
  const advanced = await advanceOriginFromAnotherWriter(trunk.origin);

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(receipt.status, "continued", JSON.stringify(receipt));
  assert.equal(receipt.allocation, candidateSha);
  assert.equal(receipt.fetched, advanced);
  assert.equal(await revParse(trunk.origin, "main"), advanced);
  await assertAnnouncedOnceOn(trunk, pin, candidateSha);
});

test("an announcement origin never received is retried as the same commit while the target stands at the requested revision", async (t) => {
  const { trunk, start } = await hostedClone(t);
  const pin = trunk.trunkSha;
  const restore = loseOriginDuringNextPush(trunk, { accepted: false });
  const uncertain = await start(pinnedAt(pin));
  restore();
  const { candidateSha } = uncertain.receipt;
  assert.match(candidateSha ?? "", /^[0-9a-f]{40}$/, JSON.stringify(uncertain));
  assert.equal(await revParse(trunk.origin, "main"), pin);

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(receipt.status, "announced", JSON.stringify(receipt));
  assert.equal(receipt.publishedSha, candidateSha);
  assert.equal(await revParse(trunk.origin, "main"), candidateSha);
  await assertAnnouncedOnceOn(trunk, pin, candidateSha);
});

test("an announcement origin never received is not retried once the target moved", async (t) => {
  const { trunk, workspace, start } = await hostedClone(t);
  const pin = trunk.trunkSha;
  const restore = loseOriginDuringNextPush(trunk, { accepted: false });
  await start(pinnedAt(pin));
  restore();
  const advanced = await advanceOriginFromAnotherWriter(trunk.origin);

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(
    receipt.status,
    "hosted-revision-moved",
    JSON.stringify(receipt),
  );
  assert.equal(receipt.observedRevision, advanced);
  assert.equal(await revParse(trunk.origin, "main"), advanced);
  assert.deepEqual(await remoteProfileNames(trunk), []);
  // Nothing of the refused announcement is left to land.
  assert.equal(await revParse(workspace, "HEAD"), pin);
});

test("a retried announcement another writer overtakes leaves the workspace at the requested revision", async (t) => {
  const { trunk, clone, workspace, start } = await hostedClone(t);
  const pin = trunk.trunkSha;
  const restore = loseOriginDuringNextPush(trunk, { accepted: false });
  await start(pinnedAt(pin));
  restore();
  await raceNextPush(trunk, clone, { "rival.txt": "their work\n" });

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(
    receipt.status,
    "hosted-revision-moved",
    JSON.stringify(receipt),
  );
  assert.equal((await remoteSubjects(trunk))[0], "rival writer");
  // Nothing of the refused announcement is left to land.
  assert.equal(await revParse(workspace, "HEAD"), pin);
});
