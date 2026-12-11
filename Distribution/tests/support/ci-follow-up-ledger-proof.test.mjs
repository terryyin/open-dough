import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  followUpKey,
  readFollowUps,
} from "../../../dashboard/server/ciFollowUpStore.ts";
import {
  registerFollowUpReceipt,
  spendRepeat,
} from "../../../dashboard/server/ciFollowUpAdmission.ts";
import {
  updateRepeat,
  withOriginalFollowUpSamples,
} from "../../../dashboard/server/ciFollowUpRetention.ts";
import {
  keepLandedCiResolution,
  readLandedCiHistory,
} from "../../../dashboard/server/landedCiHistoryStore.ts";
import { makeMe } from "./makeMe.mjs";
import { repeatLedgerFacts } from "./ciFollowUpLedgerFacts.mjs";
import { holdLedgerBytes, repeatMachine } from "./ciFollowUpMachineTest.mjs";

test("an invalid original summary preserves the request and spent allowance through a ledger update", async (t) => {
  const machine = repeatMachine(t);
  const facts = repeatLedgerFacts();
  const other = repeatLedgerFacts({ revision: "d".repeat(40) });
  await registerFollowUpReceipt(facts.project, facts.landing);
  await spendRepeat(facts.project, facts.landing, facts.request);
  await registerFollowUpReceipt(other.project, other.landing);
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
  await updateRepeat(key, (request) => ({
    ...request,
    outcome: { ...request.outcome, explanation: "observer updated" },
  }));
  const after = await readFollowUps();
  const row = after.document.landings[key];
  assert.deepEqual(row.receipts, [facts.landing.receipt]);
  assert.deepEqual(row.request.original, { ...original, proof });
  assert.equal(row.request.outcome.explanation, "observer updated");
  assert.deepEqual(after.document.landings[otherKey], wire.landings[otherKey]);
  assert.equal(
    await spendRepeat(facts.project, facts.landing, facts.request),
    false,
  );
});

test("history eviction and faster workflow representation restore the original once without another baseline sample", async (t) => {
  repeatMachine(t);
  const facts = repeatLedgerFacts();
  await registerFollowUpReceipt(facts.project, facts.landing);
  await spendRepeat(facts.project, facts.landing, facts.request);
  const rebuilt = makeMe.aLandedCiHistory
    .recording(
      facts.landing,
      "run/72/2",
      makeMe.aKeptBuild
        .with({
          ...facts.request.original,
          runId: 72,
          runAttempt: 2,
          completedAt: "2026-11-10T00:01:40Z",
        })
        .please(),
    )
    .please();
  const answer = await withOriginalFollowUpSamples(facts.project, rebuilt);
  assert.equal(
    answer.landings[facts.landing.receipt].observed.build,
    "run/71/1",
  );
  assert.deepEqual(answer.builds["run/71/1"], facts.request.original);
  assert.equal(
    Object.values(answer.landings).filter(
      (landing) => landing.observed.build === "run/72/2",
    ).length,
    0,
  );
});

test("unreadable follow-up evidence blocks a rebuilt later attempt from replacing an original sample", async (t) => {
  const machine = repeatMachine(t),
    facts = repeatLedgerFacts();
  const repeat = makeMe.aKeptBuild
    .with({
      ...facts.request.original,
      runAttempt: 2,
      completedAt: "2026-11-10T00:01:40Z",
    })
    .please();
  const resolution = makeMe.aLandedCiResolution.measuring(repeat).please();
  holdLedgerBytes(machine, "{unreadable");
  const answer = await keepLandedCiResolution(
    facts.project,
    facts.landing,
    resolution,
    [facts.landing.revision],
  );
  assert.equal(answer.landings[facts.landing.receipt].observed.kind, "gap");
  assert.match(
    answer.landings[facts.landing.receipt].observed.explanation,
    /original attempt selection is unavailable/,
  );
  assert.equal(Object.keys(answer.builds).length, 0);
});

test("an already retained exact original at attempt2 remains readable when the follow-up ledger is unreadable", async (t) => {
  const machine = repeatMachine(t),
    facts = repeatLedgerFacts();
  const original = makeMe.aKeptBuild
    .with({ ...facts.request.original, runAttempt: 2 })
    .please();
  const resolution = makeMe.aLandedCiResolution.measuring(original).please();
  await keepLandedCiResolution(facts.project, facts.landing, resolution, [
    facts.landing.revision,
  ]);
  holdLedgerBytes(machine, "{unreadable");
  const retained = await readLandedCiHistory(facts.project);
  assert.equal(
    retained.landings[facts.landing.receipt].observed.build,
    "run/71/2",
  );
  assert.equal(retained.builds["run/71/2"].completedAt, original.completedAt);
});
