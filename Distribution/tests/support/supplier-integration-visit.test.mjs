import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  consumer,
  git,
  readDependencies,
  revParse,
  run,
  supplier,
} from "./supplier-dependency-fixture.mjs";
import {
  branchedSupplier,
  executionBranch,
  identities,
  integrate,
  publishConsumers,
  recordJudgment,
  remoteMain,
  satisfied,
  seedBytes,
  selected,
  supplierBlocks,
} from "./supplier-integration-visit-fixture.mjs";
import {
  assertCheckoutUnchanged,
  captureCheckout,
  plantHumanEdit,
} from "../skills/dough-execute-plan/publication-test-fixtures.mjs";
import { retireWorktree } from "../../src/skills/dough-land/scripts/worktree-retirement.mjs";

test("Story Branch supplier integration visits a consumer added on trunk after branching before retirement", async (t) => {
  const setup = await branchedSupplier(t);
  const onBranch = await run(setup.owned, [
    "discover-consumers",
    "--supplier-identity",
    supplier.identity,
  ]);
  assert.equal(onBranch.code, 0, onBranch.stderr);
  assert.deepEqual(JSON.parse(onBranch.stdout).consumers, []);
  await plantHumanEdit(setup.trunk.integration);
  const defaultBefore = await captureCheckout(setup.trunk.integration);
  const operations = [];

  const integrated = await integrate(setup, selected);
  operations.push("integrate-and-visit");
  assert.equal(integrated.code, 0, integrated.stderr);
  const { visit, receipt, acceptedSha } = integrated.json;
  assert.equal(integrated.json.classification, "published");
  assert.equal(receipt.sha, acceptedSha);
  assert.notEqual(acceptedSha, setup.evidence);
  assert.equal(visit.status, "visited");
  assert.deepEqual(identities(visit), [
    consumer.identity,
    setup.sibling.identity,
  ]);
  assert.deepEqual(visit.problems, []);
  assert.equal(visit.checkout.relation, "fast-forwarded");
  assert.equal(visit.checkout.from, setup.closureTip);
  assert.equal(visit.checkout.revision, acceptedSha);
  assert.equal(visit.target.sha, acceptedSha);
  assert.equal(await revParse(setup.workspace, "HEAD"), acceptedSha);
  assert.equal(
    (await git(setup.workspace, "branch", "--show-current")).stdout.trim(),
    executionBranch,
  );

  for (const entry of visit.consumers) {
    const judged = await recordJudgment(
      setup,
      entry,
      acceptedSha,
      satisfied(setup, acceptedSha),
    );
    assert.equal(judged.code, 0, judged.stderr);
  }
  const final = await publishConsumers(setup, "resolve supplier B consumers");
  operations.push("publish-consumers");
  assert.equal(await remoteMain(setup), final);
  await git(setup.workspace, "merge-base", "--is-ancestor", acceptedSha, final);
  assert.notEqual(final, receipt.sha);

  const late = await readDependencies(setup.owned, setup.sibling);
  assert.equal(late.blocking.length, 0);
  assert.equal(late.dependencies[0].resolution.revision, setup.evidence);
  const older = await readDependencies(setup.owned, consumer);
  assert.equal(supplierBlocks(older), 0);
  assert.match(JSON.stringify(older.blocking), /THIRD/);
  const historical = await git(
    setup.workspace,
    "show",
    `${setup.evidence}:.planning/seeds/B.md`,
  );
  assert.match(historical.stdout, /SEED-B#b/);
  assert.equal(
    existsSync(join(setup.workspace, ".planning/seeds/B.md")),
    false,
  );

  const resolvedBytes = seedBytes(setup.workspace);
  const replay = await integrate(setup, selected);
  assert.equal(replay.code, 0, replay.stderr);
  assert.equal(replay.json.classification, "already-accepted");
  assert.equal(replay.json.visit.checkout.relation, "current");
  assert.deepEqual(
    replay.json.visit.consumers.map((entry) => entry.dependency.state),
    ["satisfied", "satisfied"],
  );
  for (const entry of replay.json.visit.consumers) {
    const repeated = await recordJudgment(
      setup,
      entry,
      acceptedSha,
      satisfied(setup, acceptedSha),
    );
    assert.equal(repeated.code, 0, repeated.stderr);
  }
  assert.equal(seedBytes(setup.workspace), resolvedBytes);
  assert.equal(
    (await git(setup.workspace, "status", "--porcelain")).stdout,
    "",
  );
  assert.equal(await revParse(setup.workspace, "HEAD"), final);

  const retired = await retireWorktree({
    repository: setup.trunk.integration,
    worktree: setup.workspace,
    branch: executionBranch,
    createdForWork: true,
    remoteBranch: executionBranch,
    contained: [acceptedSha, final],
  });
  operations.push("retire");
  assert.equal(retired.removed, true, JSON.stringify(retired));
  assert.deepEqual(operations, [
    "integrate-and-visit",
    "publish-consumers",
    "retire",
  ]);
  const remoteSeed = await git(
    setup.trunk.integration,
    "show",
    `${final}:.planning/seeds/A.md`,
  );
  assert.equal(remoteSeed.stdout, resolvedBytes);
  assertCheckoutUnchanged(
    defaultBefore,
    await captureCheckout(setup.trunk.integration),
  );
});
