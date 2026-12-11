import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  followUpKey,
  readFollowUps,
} from "../../../dashboard/server/ciFollowUpStore.ts";
import { repeatLedgerFacts } from "./ciFollowUpLedgerFacts.mjs";
import {
  holdLedgerBytes,
  repeatMachine,
  registerLanding,
  spendAllowance,
  updateObservedRepeat,
} from "./ciFollowUpMachineTest.mjs";

test("an invalid original summary preserves the request and spent allowance through a ledger update", async (t) => {
  const machine = repeatMachine(t);
  const facts = repeatLedgerFacts();
  const other = repeatLedgerFacts({ revision: "d".repeat(40) });
  await registerLanding(facts);
  await spendAllowance(facts);
  await registerLanding(other);
  const key = followUpKey(facts.project, facts.landing);
  const otherKey = followUpKey(other.project, other.landing);
  const wire = JSON.parse(readFileSync(machine.file, "utf8"));
  wire.landings[key].request.original.proof = { kind: "summary" };
  holdLedgerBytes(machine, JSON.stringify(wire));

  const before = await readFollowUps();
  assert.equal(before.kind, "document");
  const { proof, ...original } = before.document.landings[key].request.original;
  assert.deepEqual(original, facts.request.original);
  assert.equal(proof.kind, "unavailable");
  assert.equal(proof.reason, "invalid");
  assert.match(proof.detail, /summary is not a JSON object/);

  // A rejected update fails this test directly, as does loss of its evidence.
  await updateObservedRepeat(facts);
  const after = await readFollowUps();
  const row = after.document.landings[key];
  assert.deepEqual(row.receipts, [facts.landing.receipt]);
  assert.deepEqual(row.request.original, { ...original, proof });
  assert.equal(row.request.outcome.explanation, "observer updated");
  assert.deepEqual(after.document.landings[otherKey], wire.landings[otherKey]);
  assert.equal(await spendAllowance(facts), false);
});
