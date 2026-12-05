// The resolve-dependency refusal journey. Evidence refusals are proved in
// supplier-completion-evidence.test.mjs and agreement refusals in
// supplier-dependency-agreement.test.mjs.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "./makeMe.mjs";
import {
  fixture,
  supplier,
  readDependencies,
  resolveConsumer,
} from "./supplier-dependency-fixture.mjs";

test("a judgment for a consumer holding no agreement is refused with how to find it", async (t) => {
  const f = await fixture(t);
  const absent = makeMe.aBacklogEntry
    .with({ identity: "ABSENT-AGREEMENT", href: "seeds/absent-agreement.md" })
    .please();
  const home = join(f.integration, ".planning", absent.href);
  const absentHome = `# New consumer\n**Identity:** ${absent.identity}\n`;
  writeFileSync(home, absentHome);

  const missing = await resolveConsumer(f, absent, f.trunkSha, f.trunkSha, {
    ...makeMe.aSupplierAgreement.with({ supplier, state: "waiting" }).please(),
    resolution: {
      revision: f.trunkSha,
      path: ".planning/seeds/B.md#b",
      summary: "Must not create a relationship from history.",
    },
  });

  assert.equal(missing.code, 1);
  assert.match(missing.stderr, /relationship is missing/);
  assert.match(
    missing.stderr,
    /from the same checkout, run visit-consumers.*--supplier-identity/i,
  );
  for (const option of [
    "--accepted-revision",
    "--remote",
    "--target",
    "--file",
  ])
    assert.ok(missing.stderr.includes(option), `Missing ${option} in recovery`);
  assert.match(missing.stderr, /--identity and --link/);
  assert.match(missing.stderr, /read-dependencies.*--expect-dependencies/);
  assert.equal(readFileSync(home, "utf8"), absentHome);
  assert.equal(
    (await readDependencies(f.project, absent)).status,
    "not-recorded",
  );
});
