// Post-acceptance callers retain their receipts when the visit refuses input:
// Story Branch integration shows it through the installed command; Trunk
// `finish` stops at any unclean visit (supplier-trunk-closure-visit-settlement)
// and Land returns the visit beside its receipt (`publishSelectedSupplier`).
// The missing backlog directory cannot resolve inside Git.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { supplier } from "./supplier-dependency-fixture.mjs";
import {
  branchedSupplier,
  integrate,
  remoteMain,
  selected,
} from "./supplier-integration-visit-fixture.mjs";
import { visitSelectedSupplier } from "../../src/skills/dough-execute-plan/scripts/supplier-integration.mjs";

const outsideGit = "no-such-dir/PRODUCT-BACKLOG.md";
function assertRefusedVisit(visit) {
  assert.equal(visit.status, "stopped");
  assert.equal(visit.reason, "error");
  assert.match(visit.error, /not inside a Git repository/);
  assert.match(visit.recovery, /visit-consumers with this accepted revision/);
}

test("Story Branch integrate retains its accepted receipt when the consumer visit refuses the backlog path", async (t) => {
  const setup = await branchedSupplier(t);
  const result = await integrate(setup, [
    ...selected,
    "--backlog-path",
    outsideGit,
  ]);

  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.json.classification, "published");
  assert.equal(result.json.receipt.sha, result.json.acceptedSha);
  assert.equal(await remoteMain(setup), result.json.acceptedSha);
  assertRefusedVisit(result.json.visit);
});

test("a selected supplier's visit refused by its backlog path is a stopped visit, not a thrown one", (t) => {
  const owned = mkdtempSync(join(tmpdir(), "owned-"));
  t.after(() => rmSync(owned, { recursive: true, force: true }));
  const visit = visitSelectedSupplier({
    supplierIdentity: supplier.identity,
    ownedWorkspace: owned,
    acceptedSha: "a".repeat(40),
    backlogPath: outsideGit,
  });

  assertRefusedVisit(visit);
});
