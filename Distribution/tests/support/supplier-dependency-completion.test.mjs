// The resolve-dependency journeys for a completed supplier. Which evidence is
// accepted is proved in supplier-completion-evidence.test.mjs and how the
// judgment lands on the consumer home in supplier-dependency-agreement.test.mjs.
import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  fixture,
  publish,
  plan,
  supplierPlan,
  resolveConsumer,
  discover,
  homeBytes,
  consumer,
  supplier,
  readDependencies,
  git,
  run,
} from "./supplier-dependency-fixture.mjs";

test("completed integrated supplier resolves current unqueued sibling independently and survives cleanup/retry", async (t) => {
  const f = await fixture(t);
  writeFileSync(join(f.integration, supplierPlan), plan("done"));
  const evidence = await publish(f, "supplier complete with outcome proof");
  const discovered = await discover(f);
  assert.deepEqual(
    discovered.consumers.map((entry) => entry.identity).sort(),
    [consumer.identity, f.sibling.identity].sort(),
  );
  assert.deepEqual(discovered.problems, []);
  const resolved = await resolveConsumer(f, f.sibling, evidence, evidence);
  assert.equal(resolved.code, 0, resolved.stderr);
  assert.equal(
    (await readDependencies(f.project, f.sibling)).blocking.length,
    0,
  );
  assert.deepEqual(
    (await readDependencies(f.project, consumer)).blocking.map(
      (entry) => entry.supplier.identity,
    ),
    [supplier.identity, "THIRD"],
  );
  await publish(f, "publish sibling resolution");
  const beforeCleanup = homeBytes(f);
  // Queue closure never fulfills another dependency. Remove spent supplier
  // source and plan only after preserving evidence in accepted Git history.
  const closure = await run(f.project, [
    "complete",
    "--identity",
    supplier.identity,
  ]);
  assert.equal(closure.code, 0, closure.stderr);
  assert.equal(homeBytes(f), beforeCleanup);
  rmSync(join(f.integration, ".planning/seeds/B.md"));
  rmSync(join(f.integration, supplierPlan));
  const accepted = await publish(f, "delete spent completed supplier");
  const retry = await resolveConsumer(f, f.sibling, evidence, accepted);
  assert.equal(retry.code, 0, retry.stderr);
  assert.equal(homeBytes(f), beforeCleanup);
  const resolution = (await readDependencies(f.project, f.sibling))
    .dependencies[0].resolution;
  assert.equal(resolution.revision, evidence);
  assert.equal(resolution.path, ".planning/seeds/B.md#b");
  assert.match(
    resolution.summary,
    /Condition satisfied: The selected endpoint/,
  );
  const historical = await git(
    f.integration,
    "show",
    `${resolution.revision}:${resolution.path.split("#")[0]}`,
  );
  assert.match(historical.stdout, /SEED-B#b/);
});

test("planless completion resolves with explicit recoverable outcome proof", async (t) => {
  const f = await fixture(t);
  writeFileSync(
    join(f.integration, ".planning/seeds/B.md"),
    '# Supplier\n<a id="b"></a>\n### B\n**Identity:** SEED-B#b\nDelivered selected endpoint.\n',
  );
  writeFileSync(
    join(f.integration, ".planning/proof.md"),
    "The selected endpoint passed its promised behavior observation.\n",
  );
  const evidence = await publish(f);
  const resolved = await resolveConsumer(f, consumer, evidence, evidence, {}, [
    "--planless-complete",
    "--completion-file",
    ".planning/proof.md",
  ]);
  assert.equal(resolved.code, 0, resolved.stderr);
  assert.deepEqual(
    (await readDependencies(f.project, consumer)).blocking.map(
      (entry) => entry.supplier.identity,
    ),
    ["THIRD"],
  );
});
