// The checkout a current-consumer visit discovers from: a clean owned
// checkout behind the fetched target fast-forwards, one ahead stays, and
// local changes, a divergent history, an accepted revision the target lacks
// or an unreachable remote stop the visit with nothing changed.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  git,
  revParse,
  run,
  supplier,
} from "./supplier-dependency-fixture.mjs";
import { queuedReadyRepository } from "./queued-repository.mjs";
import { materializeRepository } from "./repository-fixture.mjs";
import { publishFileAsAnotherWriter } from "../skills/dough-execute-plan/publication-test-fixtures.mjs";
import { visitCurrentConsumers } from "../../src/skills/dough-product-backlog/scripts/product-backlog-dependency-consumers.mjs";
import { collectingGitDiagnostics } from "../../src/skills/dough-product-backlog/scripts/product-backlog-git-repository.mjs";

const backlog = ".planning/PRODUCT-BACKLOG.md";

async function ownedCheckout(t) {
  const trunk = await materializeRepository(
    queuedReadyRepository({ queued: [supplier] }).please(),
  );
  t.after(trunk.cleanup);
  // Git's own diagnostics stay with the visit, as the command's would.
  const visit = async (accepted, remote = "origin") => {
    const visited = await collectingGitDiagnostics(() =>
      visitCurrentConsumers(join(trunk.integration, backlog), {
        "supplier-identity": supplier.identity,
        "accepted-revision": accepted,
        remote,
        target: "main",
      }),
    );
    if (visited.threw) throw visited.error;
    return visited.result;
  };
  const advanceTrunk = (name) =>
    publishFileAsAnotherWriter(
      trunk.origin,
      join(trunk.fixture, name),
      `${name}.txt`,
    );
  return { ...trunk, visit, advanceTrunk };
}

test("a clean owned checkout behind the target fast-forwards, and one ahead of it stays", async (t) => {
  const owned = await ownedCheckout(t);
  const accepted = await owned.advanceTrunk("accepted");

  const behind = await owned.visit(accepted);
  assert.equal(behind.status, "visited");
  assert.equal(behind.checkout.relation, "fast-forwarded");
  assert.equal(behind.checkout.from, owned.trunkSha);
  assert.equal(behind.checkout.revision, accepted);

  writeFileSync(join(owned.integration, "local.txt"), "local\n");
  await git(owned.integration, "add", "local.txt");
  await git(owned.integration, "commit", "-q", "-m", "unpublished local work");
  const ahead = await owned.visit(accepted);
  assert.equal(ahead.status, "visited");
  assert.equal(ahead.checkout.relation, "ahead");
});

test("visit-consumers stops on local changes with nothing changed", async (t) => {
  const owned = await ownedCheckout(t);
  const accepted = await owned.advanceTrunk("accepted");
  const notes = join(owned.integration, "notes.txt");
  writeFileSync(notes, "owner's pending note\n");

  const dirty = await run({ directory: owned.integration }, [
    "visit-consumers",
    "--supplier-identity",
    supplier.identity,
    "--accepted-revision",
    accepted,
    "--remote",
    "origin",
    "--target",
    "main",
  ]);

  assert.equal(dirty.code, 1);
  const stopped = JSON.parse(dirty.stdout);
  assert.equal(stopped.reason, "local-changes");
  assert.deepEqual(stopped.checkout.changes, ["?? notes.txt"]);
  assert.match(stopped.recovery, /Nothing was changed/);
  assert.equal(await revParse(owned.integration, "HEAD"), owned.trunkSha);
  assert.equal(readFileSync(notes, "utf8"), "owner's pending note\n");
});

test("a divergent owned checkout stops with its history unchanged", async (t) => {
  const owned = await ownedCheckout(t);
  const accepted = await owned.advanceTrunk("accepted");
  writeFileSync(join(owned.integration, "local.txt"), "local\n");
  await git(owned.integration, "add", "local.txt");
  await git(owned.integration, "commit", "-q", "-m", "unpublished local work");
  const local = await revParse(owned.integration, "HEAD");

  const divergent = await owned.visit(accepted);

  assert.equal(divergent.status, "stopped");
  assert.equal(divergent.reason, "divergent");
  assert.equal(await revParse(owned.integration, "HEAD"), local);
});

test("an accepted revision the target lacks or an unreachable remote stops the visit", async (t) => {
  const owned = await ownedCheckout(t);

  const missing = await owned.visit("1234567890123456789012345678901234567890");
  const unreachable = await owned.visit(owned.trunkSha, "nope-remote");

  assert.equal(missing.reason, "accepted-not-on-target");
  assert.equal(unreachable.status, "stopped");
  assert.equal(unreachable.reason, "error");
  assert.match(unreachable.error, /git fetch .*nope-remote/);
  assert.match(unreachable.recovery, /visit-consumers with this accepted/);
  assert.equal(await revParse(owned.integration, "HEAD"), owned.trunkSha);
});

test("an abbreviated accepted revision is refused", async (t) => {
  const owned = await ownedCheckout(t);

  await assert.rejects(
    owned.visit(owned.trunkSha.slice(0, 12)),
    /accepted-revision must be a full Git revision/,
  );
});
